import json

import pytest
from httpx import AsyncClient

from app.core.config import get_settings


@pytest.mark.anyio
@pytest.mark.parametrize("rerank", [True, False])
async def test_evaluation_run_produces_metrics(
    client: AsyncClient,
    tmp_path,
    monkeypatch,
    fake_ai,
    rerank: bool,
) -> None:
    await client.post(
        "/api/podcasts/ingest",
        json={"youtube_url": "https://youtu.be/dQw4w9WgXcQ"},
    )

    dataset = {
        "version": 1,
        "items": [
            {
                "id": "q1",
                "youtube_video_id": "dQw4w9WgXcQ",
                "question": "What does she check when hiring engineers?",
                "expected_answer": "Shipped real projects.",
                "answerable": True,
                "gold_spans": [[30, 80]],
            },
            {
                "id": "q2",
                "youtube_video_id": "dQw4w9WgXcQ",
                "question": "What about quantum computing?",
                "expected_answer": "Not covered.",
                "answerable": False,
                "gold_spans": [],
            },
        ],
    }

    path = tmp_path / "dataset.json"
    path.write_text(json.dumps(dataset))

    monkeypatch.setattr(
        get_settings(),
        "evaluation_dataset_path",
        str(path),
    )

    created = await client.post(
        "/api/evaluation/run",
        json={"top_k": 3, "rerank": rerank},
    )

    assert created.status_code == 202, created.text

    body = (
        await client.get("/api/evaluation/results")
    ).json()

    assert body["run"]["status"] == "completed", body["run"]

    assert body["run"]["config"]["rerank"] is rerank
    assert ("RerankResult" in fake_ai.calls) is rerank

    metrics = body["run"]["metrics"]

    assert metrics["questions"] == 2
    assert metrics["hit_rate"] == 1.0
    assert metrics["abstention_accuracy"] == 1.0
    assert metrics["answer_relevance"] == 1.0
    assert len(body["results"]) == 2


@pytest.mark.anyio
async def test_evaluation_without_dataset_returns_409(
    client: AsyncClient,
    monkeypatch,
) -> None:
    monkeypatch.setattr(
        get_settings(),
        "evaluation_dataset_path",
        "/nonexistent/dataset.json",
    )

    response = await client.post(
        "/api/evaluation/run",
        json={},
    )

    assert response.status_code == 409
    assert response.json()["code"] == "DATASET_MISSING"