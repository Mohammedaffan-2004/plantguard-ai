from typing import List, Literal, Optional
from pydantic import BaseModel, Field

SeverityLevel = Literal["Healthy", "Mild", "Moderate", "Severe"]
PathogenType = Literal[
    "Healthy",
    "Fungal",
    "Bacterial",
    "Viral",
    "Oomycete",
    "Pest / Mite",
    "Unknown",
]


class BoundingBox(BaseModel):
    x1: float
    y1: float
    x2: float
    y2: float
    width: float
    height: float


class DiseasePrediction(BaseModel):
    raw_label: str
    crop: str
    disease: str
    is_healthy: bool
    confidence: float = Field(..., ge=0.0, le=1.0)
    pathogen_type: PathogenType


class LeafHealthMetrics(BaseModel):
    green_health_ratio: float = Field(..., ge=0.0, le=100.0)
    lesion_area_percent: float = Field(..., ge=0.0, le=100.0)
    chlorosis_percent: float = Field(..., ge=0.0, le=100.0)
    severity_score: float = Field(..., ge=0.0, le=100.0)


class AgronomicRecommendation(BaseModel):
    pathogen_type: PathogenType
    organic_remedies: List[str]
    chemical_treatments: List[str]
    cultural_practices: List[str]
    spread_warnings: List[str]
    quarantine_advice: str
    disclaimer: str


class ModelInfo(BaseModel):
    classifier_model: str
    leaf_analyzer: str
    inference_mode: str


class DiagnosisRecord(BaseModel):
    diagnosis_id: str
    image_url: str
    crop_name: str
    disease_name: str
    is_healthy: bool
    severity_level: SeverityLevel
    confidence_score: float = Field(..., ge=0.0, le=1.0)
    pathogen_type: PathogenType
    uncertainty_warning: Optional[str] = None
    clinical_summary: str
    top_predictions: List[DiseasePrediction] = Field(default_factory=list)
    leaf_metrics: LeafHealthMetrics
    lesion_bbox: Optional[BoundingBox] = None
    recommendations: AgronomicRecommendation
    model_info: ModelInfo
    created_at: str


class DiagnosisListResponse(BaseModel):
    items: List[DiagnosisRecord]
    total: int


class CropCount(BaseModel):
    crop: str
    count: int


class SeverityCount(BaseModel):
    severity: str
    count: int


class PathogenCount(BaseModel):
    pathogen: str
    count: int


class DailyActivityPoint(BaseModel):
    date: str
    healthy: int
    diseased: int
    total: int


class AnalyticsSummary(BaseModel):
    total_diagnoses: int
    healthy_count: int
    diseased_count: int
    severe_count: int
    average_confidence: float
    crop_distribution: List[CropCount]
    severity_distribution: List[SeverityCount]
    pathogen_distribution: List[PathogenCount]
    recent_activity: List[DailyActivityPoint]
    recent_diagnoses: List[DiagnosisRecord]
