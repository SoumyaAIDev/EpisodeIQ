"""Integration fixtures: a migrated test database, cleaned before every test, and fake AI."""

import os

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import text

from tests.fakes import CAPTIONS, FakeLLM

if not os.environ.get("TEST_DATABASE_URL"):
    pytest.skip("TEST_DATABASE_URL is not set", allow_module_level=True)

if "test" not in os.environ["TEST_DATABASE_URL"].rsplit("/", 1)[-1]:
    raise RuntimeError(
        "Safety check: the test database name must contain 'test' (tests wipe it)."
    )

from app.database.connection import get_sync_engine  # noqa: E402
from app.ingestion.youtube import VideoMetadata  # noqa: E402


TABLES = (
    "evaluation_results, evaluation_runs, research_reports, agent_runs, summaries, "
    "transcript_chunks, transcripts, podcasts"
)


@pytest.fixture(scope="session", autouse=True)
def migrated_database():
    with get_sync_engine().begin() as conn:
        conn.execute(text("DROP SCHEMA public CASCADE; CREATE SCHEMA public;"))

    command.upgrade(Config("app/database/alembic.ini"), "head")
    yield


@pytest.fixture(autouse=True)
def clean_tables():
    with get_sync_engine().begin() as conn:
        conn.execute(text(f"TRUNCATE {TABLES} CASCADE"))

    yield


@pytest.fixture(autouse=True)
def fake_ai(monkeypatch, tmp_path):
    """Replace OpenAI and YouTube with deterministic fakes everywhere they are used."""
    fake = FakeLLM()

    for module in [
        "app.services.chat_service",
        "app.rag.embedding",
        "app.summarization.map_reduce",
        "app.agents.tools",
        "app.evaluation.runner",
        "app.evaluation.judge",
        "app.ingestion.transcription",
    ]:
        monkeypatch.setattr(f"{module}.get_llm", lambda: fake)

    monkeypatch.setattr(
        "app.services.processing_services.fetch_metadata",
        lambda vid: VideoMetadata(
            title="Hiring AI Engineers",
            channel_name="AI Talks",
        ),
    )

    monkeypatch.setattr(
        "app.services.processing_services.download_audio",
        lambda vid, out_dir: tmp_path / "audio.mp3",
    )

    monkeypatch.setattr(
        "app.services.processing_services.transcribe_audio",
        lambda path: list(CAPTIONS),
    )

    return fake