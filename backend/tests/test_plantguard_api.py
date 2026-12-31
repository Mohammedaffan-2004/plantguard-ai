from io import BytesIO
from unittest.mock import patch
from fastapi.testclient import TestClient
from PIL import Image

from app.main import app
from app.schemas.diagnosis import DiseasePrediction


def _make_test_leaf_bytes() -> bytes:
    img = Image.new("RGB", (224, 224), color=(60, 145, 50))
    buf = BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


def test_health_models_and_crops_status() -> None:
    with TestClient(app) as client:
        res = client.get("/api/v1/health")
        assert res.status_code == 200
        data = res.json()
        assert data["status"] == "ok"
        assert data["app_name"] == "PlantGuard AI"

        m_res = client.get("/api/v1/models/status")
        assert m_res.status_code == 200
        assert "classifier" in m_res.json()

        c_res = client.get("/api/v1/crops")
        assert c_res.status_code == 200
        assert c_res.json()["total_crops"] == 14


def test_scan_rejects_invalid_file_type() -> None:
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/diagnoses/scan",
            files={"file": ("notes.txt", b"not an image", "text/plain")},
        )
        assert res.status_code == 400


def test_scan_history_analytics_and_pdf_flow() -> None:
    img_bytes = _make_test_leaf_bytes()
    fake_preds = [
        DiseasePrediction(
            raw_label="Tomato___Early_blight",
            crop="Tomato",
            disease="Early Blight",
            is_healthy=False,
            confidence=0.94,
            pathogen_type="Fungal",
        ),
        DiseasePrediction(
            raw_label="Tomato___Late_blight",
            crop="Tomato",
            disease="Late Blight",
            is_healthy=False,
            confidence=0.04,
            pathogen_type="Oomycete",
        ),
        DiseasePrediction(
            raw_label="Tomato___healthy",
            crop="Tomato",
            disease="Healthy Leaf",
            is_healthy=True,
            confidence=0.02,
            pathogen_type="Healthy",
        ),
    ]

    with (
        patch(
            "app.api.diagnoses.plant_disease_service.predict",
            return_value=fake_preds,
        ),
        TestClient(app) as client,
    ):
        scan_res = client.post(
            "/api/v1/diagnoses/scan",
            files={"file": ("tomato_leaf.jpg", img_bytes, "image/jpeg")},
        )
        assert scan_res.status_code == 200
        record = scan_res.json()
        diagnosis_id = record["diagnosis_id"]
        assert record["crop_name"] == "Tomato"
        assert record["disease_name"] == "Early Blight"
        assert record["pathogen_type"] == "Fungal"
        assert record["is_healthy"] is False
        assert len(record["top_predictions"]) == 3

        list_res = client.get("/api/v1/diagnoses")
        assert list_res.status_code == 200
        assert any(item["diagnosis_id"] == diagnosis_id for item in list_res.json()["items"])

        analytics_res = client.get("/api/v1/analytics")
        assert analytics_res.status_code == 200
        assert analytics_res.json()["total_diagnoses"] >= 1

        pdf_res = client.get(f"/api/v1/diagnoses/{diagnosis_id}/report")
        assert pdf_res.status_code == 200
        assert pdf_res.headers["content-type"] == "application/pdf"
        assert pdf_res.content[:4] == b"%PDF"

        del_res = client.delete(f"/api/v1/diagnoses/{diagnosis_id}")
        assert del_res.status_code == 200
        assert del_res.json()["deleted"] is True
