"""The agent really calls tools, pauses before email, and resumes after a human decision."""

import uuid

import pytest
from httpx import AsyncClient
from langchain_core.messages import AIMessage

from app.agents.state import AgentContext
from app.agents.tools import NOT_ALLOWED, build_tools
from tests.fakes import ScriptedChatModel, ScriptQueue

EMAIL = "me@example.com"


def _script(podcast_id: str) -> list[AIMessage]:
    return [
        AIMessage(
            content="",
            tool_calls=[
                {
                    "id": "call_1",
                    "name": "search_chunks",
                    "args": {
                        "query": "hiring advice",
                        "podcast_id": podcast_id,
                    },
                }
            ],
        ),
        AIMessage(
            content="",
            tool_calls=[
                {
                    "id": "call_2",
                    "name": "send_email",
                    "args": {
                        "recipient": EMAIL,
                        "subject": "Lessons",
                        "content": "1. Ship real projects",
                    },
                }
            ],
        ),
        AIMessage(
            content="Here are the lessons. The email step is finished."
        ),
    ]


@pytest.fixture
def scripted_agent(monkeypatch):
    sent: list[tuple] = []
    queue = ScriptQueue()

    monkeypatch.setattr(
        "app.agents.research_agent.get_chat_model",
        lambda: ScriptedChatModel(script=queue),
    )
    monkeypatch.setattr(
        "app.agents.tools.smtp_send",
        lambda *args: sent.append(args),
    )

    return queue, sent


async def _podcast(client: AsyncClient) -> str:
    response = await client.post(
        "/api/podcasts/ingest",
        json={"youtube_url": "https://youtu.be/dQw4w9WgXcQ"},
    )

    return response.json()["podcast_id"]


@pytest.mark.anyio
async def test_agent_pauses_then_sends_after_approval(
    client: AsyncClient,
    scripted_agent,
) -> None:
    state, sent = scripted_agent
    podcast_id = await _podcast(client)
    state.items.extend(_script(podcast_id))

    created = await client.post(
        "/api/agent/run",
        json={
            "message": "Find the lessons and email them to me",
            "podcast_ids": [podcast_id],
            "user_email": EMAIL,
        },
    )

    assert created.status_code == 202
    run_id = created.json()["run_id"]

    run = (
        await client.get(f"/api/agent/{run_id}/status")
    ).json()

    assert run["status"] == "awaiting_confirmation", run
    assert run["pending_action"]["tool"] == "send_email"
    assert [s["tool"] for s in run["steps"]] == [
        "search_chunks",
        "send_email",
    ]
    assert run["steps"][0]["status"] == "done"
    assert "hire" in run["steps"][0]["result_preview"].lower()
    assert sent == []  # nothing sent before approval

    confirm = await client.post(
        f"/api/agent/{run_id}/confirm",
        json={"approved": True},
    )

    assert confirm.status_code == 202

    run = (
        await client.get(f"/api/agent/{run_id}/status")
    ).json()

    assert run["status"] == "completed", run
    assert run["final_output"].startswith("Here are the lessons")
    assert run["steps"][1]["status"] == "done"
    assert sent == [(EMAIL, "Lessons", "1. Ship real projects")]

    again = await client.post(
        f"/api/agent/{run_id}/confirm",
        json={"approved": True},
    )

    assert again.status_code == 409


@pytest.mark.anyio
async def test_agent_rejected_email_is_not_sent(
    client: AsyncClient,
    scripted_agent,
) -> None:
    state, sent = scripted_agent
    podcast_id = await _podcast(client)
    state.items.extend(_script(podcast_id))

    run_id = (
        await client.post(
            "/api/agent/run",
            json={
                "message": "Email me the lessons",
                "podcast_ids": [podcast_id],
                "user_email": EMAIL,
            },
        )
    ).json()["run_id"]

    await client.post(
        f"/api/agent/{run_id}/confirm",
        json={"approved": False},
    )

    run = (
        await client.get(f"/api/agent/{run_id}/status")
    ).json()

    assert run["status"] == "completed"
    assert run["steps"][1]["status"] == "rejected"
    assert sent == []


@pytest.mark.anyio
async def test_agent_rejects_unknown_podcast(
    client: AsyncClient,
) -> None:
    response = await client.post(
        "/api/agent/run",
        json={
            "message": "hi there",
            "podcast_ids": [
                "00000000-0000-0000-0000-000000000000"
            ],
        },
    )

    assert response.status_code == 400
    assert response.json()["code"] == "INVALID_PODCAST"


@pytest.mark.anyio
async def test_two_emails_in_one_step_are_each_sent_once(
    client: AsyncClient,
    scripted_agent,
) -> None:
    state, sent = scripted_agent
    podcast_id = await _podcast(client)
    state.items.extend(
        [
            AIMessage(
                content="",
                tool_calls=[
                    {
                        "id": f"mail_{n}",
                        "name": "send_email",
                        "args": {
                            "recipient": EMAIL,
                            "subject": f"Mail {n}",
                            "content": "Hi",
                        },
                    }
                    for n in (1, 2)
                ],
            ),
            AIMessage(content="Both emails are handled."),
        ]
    )

    run_id = (
        await client.post(
            "/api/agent/run",
            json={
                "message": "Send me two emails",
                "podcast_ids": [podcast_id],
                "user_email": EMAIL,
            },
        )
    ).json()["run_id"]

    for expected_status in ("awaiting_confirmation", "completed"):
        await client.post(
            f"/api/agent/{run_id}/confirm",
            json={"approved": True},
        )
        run = (await client.get(f"/api/agent/{run_id}/status")).json()
        assert run["status"] == expected_status, run

    assert [subject for _, subject, _ in sent] == ["Mail 1", "Mail 2"]


def test_tools_refuse_podcasts_outside_the_selection() -> None:
    selected, other = uuid.uuid4(), str(uuid.uuid4())
    tools = {
        t.name: t
        for t in build_tools(AgentContext(run_id=uuid.uuid4(), podcast_ids=[selected]))
    }

    for name, args in {
        "get_transcript": {"podcast_id": other},
        "search_chunks": {"query": "hiring", "podcast_id": other},
        "summarize_section": {
            "podcast_id": other,
            "start_time": "0:00",
            "end_time": "1:00",
        },
        "extract_action_items": {"podcast_id": other},
        "extract_recommendations": {"podcast_id": other},
        "compare_podcasts": {"podcast_ids": [str(selected), other]},
    }.items():
        assert tools[name].invoke(args) == NOT_ALLOWED, name
