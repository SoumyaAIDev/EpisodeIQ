import uuid

import pytest

from app.core.exceptions import ExternalServiceError
from app.rag.query import rewrite_question
from app.rag.reranker import apply_ranking, rerank_async, rerank_sync
from app.rag.retriever import RetrievedChunk

HISTORY = [{"role": "user", "content": "Who is the guest?"}]


def _chunks(count: int) -> list[RetrievedChunk]:
    return [
        RetrievedChunk(
            chunk_id=uuid.uuid4(),
            podcast_id=uuid.uuid4(),
            podcast_title="A",
            youtube_video_id=None,
            content=f"passage {n}",
            start_seconds=0,
            end_seconds=1,
            score=0.0,
            similarity=0.0,
        )
        for n in range(1, count + 1)
    ]


class BrokenLLM:
    def structured(self, *args, **kwargs):
        raise ExternalServiceError("OpenAI is down", "OPENAI_ERROR", 502)

    async def astructured(self, *args, **kwargs):
        return self.structured()


def test_ranking_ignores_bad_numbers_and_fills_gaps() -> None:
    chunks = _chunks(4)
    ranked = apply_ranking(chunks, [3, 3, 99, 0, -1, 1], top_k=3)

    assert ranked == [chunks[2], chunks[0], chunks[1]]


@pytest.mark.anyio
async def test_chat_still_works_when_the_small_model_fails() -> None:
    chunks = _chunks(3)

    assert await rerank_async(BrokenLLM(), "q", chunks, 2) == chunks[:2]
    assert await rewrite_question(BrokenLLM(), "And him?", HISTORY) == "And him?"


@pytest.mark.anyio
async def test_first_question_is_not_rewritten() -> None:
    # llm=None proves the model is not called without history.
    assert await rewrite_question(None, "Who is the guest?", []) == "Who is the guest?"


def test_evaluation_does_not_hide_rerank_failures() -> None:
    with pytest.raises(ExternalServiceError):
        rerank_sync(BrokenLLM(), "q", _chunks(3), 2, strict=True)
