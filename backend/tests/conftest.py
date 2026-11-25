"""Shared test setup.

Unit tests need nothing. Integration tests need a PostgreSQL database with pgvector:
    TEST_DATABASE_URL=postgresql://podcast:podcast@localhost:5432/podcast_agent_test pytest
"""

import os

# Settings must be set BEFORE the app is imported (they are read once and cached).
_TEST_DB = os.environ.get("TEST_DATABASE_URL")

if _TEST_DB:
    base = _TEST_DB.split("://", 1)[1]
    os.environ["DATABASE_URL"] = f"postgresql+asyncpg://{base}"
    os.environ["SYNC_DATABASE_URL"] = f"postgresql+psycopg://{base}"

os.environ["CELERY_TASK_ALWAYS_EAGER"] = "true"  # run background jobs inline
os.environ["OPENAI_API_KEY"] = ""  # never call the real API in tests
os.environ.setdefault("UPLOAD_DIR", "/tmp/podcast-agent-test-uploads")

from collections.abc import AsyncIterator  # noqa: E402

import pytest  # noqa: E402
from httpx import ASGITransport, AsyncClient  # noqa: E402

from app.database.connection import engine  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.fixture
async def client() -> AsyncIterator[AsyncClient]:
    """HTTP client that calls the app directly (no real server needed)."""
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
    ) as c:
        yield c

    await engine.dispose()  # each test has its own event loop; close its connections