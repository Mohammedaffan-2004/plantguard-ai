from datetime import datetime, timezone
import csv
from io import BytesIO, StringIO
import uuid
from typing import Optional
from fastapi import APIRouter, File, Form, HTTPException, Query, Response, UploadFile
from PIL import Image, UnidentifiedImageError

from app.core.config import get_settings
from app.schemas.diagnosis import (
    AnalyticsSummary,
    DiagnosisListResponse,
    DiagnosisRecord,
    ModelInfo,
)
from app.services.diagnosis_repository import diagnosis_repository
from app.services.plant_disease_service import SUPPORTED_CROPS, plant_disease_service
from app.services.recommendation_service import recommendation_service
from app.services.report_service import report_service

router = APIRouter(tags=["PlantGuard AI"])

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/jpg"}


@router.post("/diagnoses/scan", response_model=DiagnosisRecord)
async def scan_plant_leaf(
    file: UploadFile = File(...),
    confidence_threshold: float = Form(default=0.35),
    crop_hint: str = Form(default=""),
    growth_stage: str = Form(default="Vegetative"),
    temperature_c: float = Form(default=26.0),
    humidity_pct: float = Form(default=68.0),
    symptoms: str = Form(default=""),
) -> DiagnosisRecord:
    settings = get_settings()
    if file.content_type and file.content_type.lower() not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Please upload a JPG, PNG, or WEBP leaf image.",
        )

    raw_bytes = await file.read()
    max_bytes = settings.max_upload_mb * 1024 * 1024
    if len(raw_bytes) > max_bytes:
        raise HTTPException(
            status_code=400,
            detail=f"Image exceeds maximum size of {settings.max_upload_mb} MB.",
        )

    try:
        image = Image.open(BytesIO(raw_bytes)).convert("RGB")
    except (UnidentifiedImageError, Exception) as exc:
        raise HTTPException(status_code=400, detail="Invalid or corrupted image file.") from exc

    diagnosis_id = f"PG-{uuid.uuid4().hex[:10].upper()}"
    ext = "png" if (file.filename or "").lower().endswith(".png") else "jpg"
    filename = f"{diagnosis_id}.{ext}"
    save_path = settings.upload_path / filename
    image.save(save_path, format="PNG" if ext == "png" else "JPEG", quality=92)
    image_url = f"/uploads/{filename}"

    # 1. Deep Learning Plant Disease Classification (MobileNetV2 - 38 PlantVillage classes)
    top_predictions = plant_disease_service.predict(image, top_k=3)
    primary = top_predictions[0]

    # 2. Leaf Color & Lesion Severity Analysis
    leaf_metrics, lesion_bbox, severity_level = plant_disease_service.analyze_leaf_regions(
        image, is_healthy=primary.is_healthy
    )

    uncertainty_warning: Optional[str] = None
    threshold = max(0.15, min(0.95, confidence_threshold))
    if primary.confidence < max(0.55, threshold):
        uncertainty_warning = (
            "Model confidence is moderate/low. Retake the photo with a single leaf centered "
            "against a plain background in bright natural daylight."
        )

    if primary.is_healthy:
        clinical_summary = (
            f"Leaf sample identified as {crop_hint or primary.crop} (Healthy · {growth_stage} stage) with "
            f"{primary.confidence * 100:.1f}% AI confidence and {leaf_metrics.green_health_ratio:.1f}% "
            f"healthy foliage at {temperature_c:.0f}°C / {humidity_pct:.0f}% RH."
        )
    else:
        spread_note = (
            "High humidity favors rapid fungal/oomycete spread."
            if humidity_pct >= 75
            else ("Warm conditions accelerate insect vector activity." if temperature_c >= 28 else "Monitor adjacent plants over 48 hours.")
        )
        clinical_summary = (
            f"Detected {primary.disease} ({primary.pathogen_type} pathogen) on {crop_hint or primary.crop} "
            f"({growth_stage} stage) with {primary.confidence * 100:.1f}% AI confidence. "
            f"Estimated {severity_level} severity ({leaf_metrics.lesion_area_percent:.1f}% lesion area). "
            f"Field Weather ({temperature_c:.0f}°C, {humidity_pct:.0f}% RH): {spread_note}"
        )

    recommendations = recommendation_service.build_recommendations(
        crop_name=crop_hint or primary.crop,
        disease_name=primary.disease,
        pathogen_type=primary.pathogen_type,
        severity_level=severity_level,
    )
    if humidity_pct >= 75 and not primary.is_healthy:
        recommendations.spread_warnings.append(
            f"Field humidity is {humidity_pct:.0f}% — avoid overhead irrigation to curb spore germination."
        )
    if symptoms.strip():
        recommendations.cultural_practices.append(
            f"Reported field symptoms ({symptoms.strip()}) logged for follow-up scouting."
        )

    record = DiagnosisRecord(
        diagnosis_id=diagnosis_id,
        image_url=image_url,
        crop_name=crop_hint or primary.crop,
        disease_name=primary.disease,
        is_healthy=primary.is_healthy,
        severity_level=severity_level,
        confidence_score=primary.confidence,
        pathogen_type=primary.pathogen_type,
        uncertainty_warning=uncertainty_warning,
        clinical_summary=clinical_summary,
        top_predictions=top_predictions,
        leaf_metrics=leaf_metrics,
        lesion_bbox=lesion_bbox,
        recommendations=recommendations,
        model_info=ModelInfo(
            classifier_model=settings.plant_disease_model_id,
            leaf_analyzer="RGB Chlorophyll & Lesion Ratio Analyzer",
            inference_mode="mobilenet_v2_plantvillage_38",
        ),
        created_at=datetime.now(timezone.utc).isoformat(),
    )

    await diagnosis_repository.save(record)
    return record


@router.get("/diagnoses", response_model=DiagnosisListResponse)
async def list_diagnoses(
    severity: Optional[str] = Query(default=None),
    crop: Optional[str] = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
) -> DiagnosisListResponse:
    items = await diagnosis_repository.list_all(severity=severity, crop=crop, limit=limit)
    return DiagnosisListResponse(items=items, total=len(items))


@router.get("/diagnoses/export.csv")
async def export_diagnoses_csv() -> Response:
    items = await diagnosis_repository.list_all(limit=500)
    buf = StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "Diagnosis ID",
            "Crop",
            "Disease",
            "Severity",
            "Pathogen Type",
            "Confidence (%)",
            "Green Health (%)",
            "Lesion Area (%)",
            "Created At",
        ]
    )
    for it in items:
        writer.writerow(
            [
                it.diagnosis_id,
                it.crop_name,
                it.disease_name,
                it.severity_level,
                it.pathogen_type,
                round(it.confidence_score * 100, 1),
                round(it.leaf_metrics.green_health_ratio, 1),
                round(it.leaf_metrics.lesion_area_percent, 1),
                it.created_at,
            ]
        )
    return Response(
        content=buf.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="plantguard_diagnoses.csv"'},
    )


@router.get("/diagnoses/{diagnosis_id}", response_model=DiagnosisRecord)
async def get_diagnosis(diagnosis_id: str) -> DiagnosisRecord:
    record = await diagnosis_repository.get_by_id(diagnosis_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Diagnosis record not found.")
    return record


@router.delete("/diagnoses/{diagnosis_id}")
async def delete_diagnosis(diagnosis_id: str) -> dict:
    deleted = await diagnosis_repository.delete_by_id(diagnosis_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Diagnosis record not found.")
    return {"deleted": True, "diagnosis_id": diagnosis_id}


@router.get("/diagnoses/{diagnosis_id}/report")
async def download_diagnosis_report(diagnosis_id: str) -> Response:
    record = await diagnosis_repository.get_by_id(diagnosis_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Diagnosis record not found.")
    pdf_bytes = report_service.generate_diagnosis_pdf(record)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{diagnosis_id}_plantguard_report.pdf"'
        },
    )


@router.get("/analytics", response_model=AnalyticsSummary)
async def get_analytics() -> AnalyticsSummary:
    return await diagnosis_repository.get_analytics()


@router.get("/crops")
async def list_supported_crops() -> dict:
    return {"total_crops": len(SUPPORTED_CROPS), "crops": SUPPORTED_CROPS}


@router.get("/models/status")
async def get_model_status() -> dict:
    return {
        "classifier": plant_disease_service.get_status(),
    }
