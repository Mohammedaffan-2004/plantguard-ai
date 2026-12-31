from fastapi.testclient import TestClient
from app.main import app


def test_health_endpoint_returns_ok() -> None:
    with TestClient(app) as client:
        response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["app_name"] == "PlantGuard AI"
    assert data["database"] in {"sqlite_connected", "mongodb_connected", "mongodb_unreachable"}
    assert "timestamp" in data


def test_openapi_docs_available() -> None:
    with TestClient(app) as client:
        response = client.get("/openapi.json")
    assert response.status_code == 200
    assert response.json()["info"]["title"] == "PlantGuard AI"
