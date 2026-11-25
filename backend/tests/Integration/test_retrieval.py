"""Hybrid search runs on real PostgreSQL + pgvector."""

import uuid

from app.database.connection import sync_session
from app.models import Podcast, TranscriptChunk
from app.rag.retriever import search_chunks_sync
from tests.fakes import fake_embedding

TEXTS = [
    "We discuss hiring and interviews for AI engineers.",
    "pgvector stores embeddings inside PostgreSQL.",
    "Cooking pasta takes about ten minutes.",
]


def _seed() -> tuple[uuid.UUID, uuid.UUID]:
    with sync_session() as session:
        a = Podcast(
            source_type="youtube",
            youtube_video_id="aaaaaaaaaaa",
            title="A",
            status="completed",
        )
        b = Podcast(
            source_type="youtube",
            youtube_video_id="bbbbbbbbbbb",
            title="B",
            status="completed",
        )

        session.add_all([a, b])
        session.flush()

        for i, content in enumerate(TEXTS):
            session.add(
                TranscriptChunk(
                    podcast_id=a.id,
                    chunk_index=i,
                    content=content,
                    start_seconds=i * 60,
                    end_seconds=i * 60 + 60,
                    token_count=10,
                    embedding=fake_embedding(content),
                )
            )

        session.add(
            TranscriptChunk(
                podcast_id=b.id,
                chunk_index=0,
                content="pgvector tips and tricks",
                start_seconds=0,
                end_seconds=60,
                token_count=5,
                embedding=fake_embedding("pgvector tips and tricks"),
            )
        )

        session.commit()
        return a.id, b.id


def test_hybrid_and_vector_search_rank_relevant_chunk_first() -> None:
    a, _ = _seed()
    query = "How does pgvector store embeddings?"

    with sync_session() as session:
        for mode in ("hybrid", "vector"):
            results = search_chunks_sync(
                session,
                query,
                fake_embedding(query),
                [a],
                top_k=2,
                mode=mode,
            )

            assert results[0].content == TEXTS[1], mode
            assert results[0].timestamp_label == "1:00"


def test_filter_by_podcast_and_search_all() -> None:
    a, b = _seed()
    query = "pgvector"

    with sync_session() as session:
        only_b = search_chunks_sync(
            session,
            query,
            fake_embedding(query),
            [b],
            top_k=5,
        )

        everything = search_chunks_sync(
            session,
            query,
            fake_embedding(query),
            None,
            top_k=10,
        )

    assert {r.podcast_id for r in only_b} == {b}
    assert {r.podcast_id for r in everything} == {a, b}