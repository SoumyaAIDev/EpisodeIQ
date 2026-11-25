import pytest
from httpx import AsyncClient

from app.api.routes import health


async def _yes() -> bool:
    return True


async def _no() -> bool:
    return False


@pytest.mark.anyio
async def test_health_ok(
    client: AsyncClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(health, "check_database", _yes)
    monkeypatch.setattr(health, "check_redis", _yes)

    response = await client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "database": True,
        "redis": True,
    }


@pytest.mark.anyio
async def test_health_degraded(
    client: AsyncClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(health, "check_database", _no)
    monkeypatch.setattr(health, "check_redis", _yes)

    response = await client.get("/api/health")

    assert response.status_code == 503
    assert response.json()["database"] is False


@pytest.mark.anyio
async def test_unknown_route_returns_json_error(
    client: AsyncClient,
) -> None:
    response = await client.get("/api/does-not-exist")

    assert response.status_code == 404
    assert response.json() == {
        "detail": "Not Found",
        "code": "NOT_FOUND",
    }


@pytest.mark.anyio
async def test_validation_error_shape(
    client: AsyncClient,
) -> None:
    response = await client.post("/api/podcasts/ingest", json={})

    assert response.status_code == 422
    assert response.json()["code"] == "VALIDATION_ERROR"