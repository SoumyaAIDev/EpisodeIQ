"""Full journey: ingest -> process (inline worker) -> details -> chat -> research -> delete."""

import pytest
from httpx import AsyncClient

URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ"


async def _ingest(client: AsyncClient) -> str:
    response = await client.post(
        "/api/podcasts/ingest",
        json={"youtube_url": URL},
    )

    assert response.status_code == 202, response.text

    return response.json()["podcast_id"]


@pytest.mark.anyio
async def test_ingest_processes_and_summarises(
    client: AsyncClient,
) -> None:
    podcast_id = await _ingest(client)

    status = (
        await client.get(f"/api/podcasts/{podcast_id}/status")
    ).json()

    assert status["status"] == "completed", status
    assert status["progress"] == 100

    details = (
        await client.get(f"/api/podcasts/{podcast_id}")
    ).json()

    assert details["title"] == "Hiring AI Engineers"
    assert details["duration_seconds"] == 260

    transcript = (
        await client.get(f"/api/podcasts/{podcast_id}/transcript")
    ).json()

    assert len(transcript["segments"]) == 5
    assert transcript["source"] == "whisper"

    summary = (
        await client.get(f"/api/podcasts/{podcast_id}/summary")
    ).json()

    assert summary["insights"]["technologies"] == [
        "pgvector",
        "LangGraph",
    ]

    listing = (await client.get("/api/podcasts")).json()

    assert listing["total"] == 1
    assert listing["status_counts"] == {"completed": 1}


@pytest.mark.anyio
async def test_duplicate_url_returns_existing(
    client: AsyncClient,
) -> None:
    first = await _ingest(client)

    again = await client.post(
        "/api/podcasts/ingest",
        json={
            "youtube_url": "https://youtu.be/dQw4w9WgXcQ"
        },
    )

    assert again.status_code == 200
    assert again.json() == {
        "podcast_id": first,
        "status": "completed",
        "already_exists": True,
    }


@pytest.mark.anyio
async def test_invalid_url_rejected(
    client: AsyncClient,
) -> None:
    response = await client.post(
        "/api/podcasts/ingest",
        json={"youtube_url": "https://example.com/video"},
    )

    assert response.status_code == 400
    assert response.json()["code"] == "INVALID_URL"


@pytest.mark.anyio
async def test_chat_returns_grounded_answer_with_timestamps(
    client: AsyncClient,
) -> None:
    podcast_id = await _ingest(client)

    response = await client.post(
        "/api/chat",
        json={
            "podcast_id": podcast_id,
            "question": "What does she check when she hires AI engineers?",
        },
    )

    assert response.status_code == 200, response.text

    body = response.json()

    assert body["found_in_sources"] is True

    first = body["sources"][0]

    assert first["cited"] is True
    assert first["youtube_url"].startswith(
        "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t="
    )
    assert "hire" in " ".join(
        s["snippet"] for s in body["sources"]
    ).lower()


@pytest.mark.anyio
async def test_chat_says_not_found(
    client: AsyncClient,
) -> None:
    podcast_id = await _ingest(client)

    body = (
        await client.post(
            "/api/chat",
            json={
                "podcast_id": podcast_id,
                "question": "What about quantum computing?",
            },
        )
    ).json()

    assert body["found_in_sources"] is False
    assert all(not s["cited"] for s in body["sources"])


@pytest.mark.anyio
async def test_follow_up_is_rewritten_and_results_are_reranked(
    client: AsyncClient,
    fake_ai,
) -> None:
    podcast_id = await _ingest(client)
    fake_ai.standalone_question = "Which databases store embeddings with pgvector?"
    fake_ai.ranking = [2, 1]

    response = await client.post(
        "/api/chat",
        json={
            "podcast_id": podcast_id,
            "question": "What else did she say about that?",
            "history": [
                {"role": "user", "content": "What does she use for retrieval?"},
                {"role": "assistant", "content": "She uses pgvector."},
            ],
            "top_k": 1,
        },
    )

    assert response.status_code == 200, response.text
    assert fake_ai.embedded_queries == [fake_ai.standalone_question]
    assert fake_ai.calls[-3:] == [
        "StandaloneQuestion",
        "RerankResult",
        "GroundedAnswer",
    ]
    assert len(response.json()["sources"]) == 1


@pytest.mark.anyio
async def test_research_across_podcasts(
    client: AsyncClient,
) -> None:
    await _ingest(client)

    body = (
        await client.post(
            "/api/research/search",
            json={"query": "Which tools for RAG and agents?"},
        )
    ).json()

    assert body["podcasts_matched"][0]["title"] == "Hiring AI Engineers"
    assert body["podcasts_matched"][0]["source_count"] >= 1


@pytest.mark.anyio
async def test_failed_download_marks_podcast_failed(
    client: AsyncClient,
    monkeypatch,
) -> None:
    from app.ingestion.youtube import CaptionsFetchError

    def no_audio(video_id, output_dir):
        raise CaptionsFetchError("Could not retrieve audio from YouTube")

    monkeypatch.setattr(
        "app.services.processing_services.download_audio",
        no_audio,
    )

    podcast_id = await _ingest(client)

    status = (
        await client.get(f"/api/podcasts/{podcast_id}/status")
    ).json()

    assert status["status"] == "failed"

    chat = await client.post(
        "/api/chat",
        json={
            "podcast_id": podcast_id,
            "question": "anything?",
        },
    )

    assert chat.status_code == 409
    assert chat.json()["code"] == "PODCAST_NOT_READY"


@pytest.mark.anyio
async def test_upload_rejects_wrong_file_type(
    client: AsyncClient,
) -> None:
    response = await client.post(
        "/api/podcasts/upload-audio",
        files={
            "file": ("notes.txt", b"hello", "text/plain")
        },
    )

    assert response.status_code == 400
    assert response.json()["code"] == "INVALID_FILE"


@pytest.mark.anyio
async def test_delete_podcast(
    client: AsyncClient,
) -> None:
    podcast_id = await _ingest(client)

    assert (
        await client.delete(f"/api/podcasts/{podcast_id}")
    ).status_code == 204

    assert (
        await client.get(f"/api/podcasts/{podcast_id}")
    ).status_code == 404