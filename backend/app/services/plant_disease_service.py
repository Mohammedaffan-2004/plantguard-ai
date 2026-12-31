import logging
import re
import threading
from typing import Dict, List, Optional, Tuple
import numpy as np
from PIL import Image

from app.core.config import get_settings
from app.schemas.diagnosis import (
    BoundingBox,
    DiseasePrediction,
    LeafHealthMetrics,
    PathogenType,
    SeverityLevel,
)

logger = logging.getLogger(__name__)

SUPPORTED_CROPS: List[Dict[str, object]] = [
    {
        "crop": "Apple",
        "diseases": ["Apple Scab", "Black Rot", "Cedar Apple Rust", "Healthy"],
    },
    {"crop": "Blueberry", "diseases": ["Healthy"]},
    {"crop": "Cherry", "diseases": ["Powdery Mildew", "Healthy"]},
    {
        "crop": "Corn (Maize)",
        "diseases": [
            "Cercospora Leaf Spot / Gray Leaf Spot",
            "Common Rust",
            "Northern Leaf Blight",
            "Healthy",
        ],
    },
    {
        "crop": "Grape",
        "diseases": ["Black Rot", "Esca (Black Measles)", "Leaf Blight", "Healthy"],
    },
    {"crop": "Orange", "diseases": ["Haunglongbing (Citrus Greening)"]},
    {"crop": "Peach", "diseases": ["Bacterial Spot", "Healthy"]},
    {"crop": "Pepper (Bell)", "diseases": ["Bacterial Spot", "Healthy"]},
    {"crop": "Potato", "diseases": ["Early Blight", "Late Blight", "Healthy"]},
    {"crop": "Raspberry", "diseases": ["Healthy"]},
    {"crop": "Soybean", "diseases": ["Healthy"]},
    {"crop": "Squash", "diseases": ["Powdery Mildew"]},
    {"crop": "Strawberry", "diseases": ["Leaf Scorch", "Healthy"]},
    {
        "crop": "Tomato",
        "diseases": [
            "Bacterial Spot",
            "Early Blight",
            "Late Blight",
            "Leaf Mold",
            "Septoria Leaf Spot",
            "Spider Mites (Two-Spotted Spider Mite)",
            "Target Spot",
            "Tomato Yellow Leaf Curl Virus",
            "Tomato Mosaic Virus",
            "Healthy",
        ],
    },
]


def infer_pathogen_type(disease_name: str, is_healthy: bool) -> PathogenType:
    if is_healthy:
        return "Healthy"
    low = disease_name.lower()
    if "virus" in low or "curl" in low or "mosaic" in low:
        return "Viral"
    if "bacterial" in low or "huanglongbing" in low or "haunglongbing" in low or "greening" in low:
        return "Bacterial"
    if "late blight" in low:
        return "Oomycete"
    if "mite" in low or "pest" in low:
        return "Pest / Mite"
    if any(
        kw in low
        for kw in (
            "blight",
            "rust",
            "scab",
            "rot",
            "mildew",
            "mold",
            "spot",
            "scorch",
            "esca",
            "measles",
        )
    ):
        return "Fungal"
    return "Unknown"


def parse_plant_label(raw_label: str) -> Tuple[str, str, bool]:
    """Parse PlantVillage-style labels like 'Tomato___Early_blight' or 'Tomato with Early Blight'."""
    cleaned = raw_label.strip()
    if "___" in cleaned:
        crop_part, disease_part = cleaned.split("___", 1)
    elif " with " in cleaned.lower():
        parts = re.split(r"\s+with\s+", cleaned, maxsplit=1, flags=re.IGNORECASE)
        crop_part = parts[0]
        disease_part = parts[1] if len(parts) > 1 else "Healthy"
    elif " - " in cleaned:
        crop_part, disease_part = cleaned.split(" - ", 1)
    else:
        tokens = cleaned.replace("_", " ").split()
        crop_part = tokens[0] if tokens else "Plant"
        disease_part = " ".join(tokens[1:]) if len(tokens) > 1 else "Healthy"

    crop_name = crop_part.replace("_", " ").replace("(maize)", "(Maize)").strip().title()
    crop_name = crop_name.replace("(Maize)", "(Maize)").replace("Bell ", "Bell ")
    if "Pepper" in crop_name and "Bell" in crop_name:
        crop_name = "Pepper (Bell)"
    elif "Corn" in crop_name:
        crop_name = "Corn (Maize)"
    elif "Cherry" in crop_name:
        crop_name = "Cherry"

    disease_clean = disease_part.replace("_", " ").strip()
    is_healthy = "healthy" in disease_clean.lower()
    if is_healthy:
        disease_name = "Healthy Leaf"
    else:
        disease_name = " ".join(w.capitalize() for w in disease_clean.split())

    return crop_name, disease_name, is_healthy


class PlantDiseaseService:
    """Classifies plant leaf diseases using MobileNetV2 fine-tuned on PlantVillage (38 classes)."""

    def __init__(self) -> None:
        self._processor = None
        self._model = None
        self._lock = threading.Lock()
        self._load_error: Optional[str] = None

    def _get_model(self):
        if self._model is not None and self._processor is not None:
            return self._processor, self._model
        with self._lock:
            if self._model is not None and self._processor is not None:
                return self._processor, self._model
            try:
                from transformers import AutoImageProcessor, AutoModelForImageClassification

                settings = get_settings()
                logger.info("Loading plant disease model: %s", settings.plant_disease_model_id)
                self._processor = AutoImageProcessor.from_pretrained(settings.plant_disease_model_id)
                self._model = AutoModelForImageClassification.from_pretrained(
                    settings.plant_disease_model_id
                )
                self._model.eval()
                self._load_error = None
            except Exception as exc:
                self._load_error = str(exc)
                logger.exception("Failed to load plant disease model: %s", exc)
                raise
        return self._processor, self._model

    def get_status(self) -> Dict[str, str]:
        settings = get_settings()
        return {
            "model": settings.plant_disease_model_id,
            "loaded": "yes" if self._model is not None else "lazy",
            "error": self._load_error or "",
            "supported_crops": str(len(SUPPORTED_CROPS)),
        }

    def predict(self, image: Image.Image, top_k: int = 3) -> List[DiseasePrediction]:
        """Run MobileNetV2 inference and return top-k DiseasePrediction results."""
        import torch

        processor, model = self._get_model()
        rgb_image = image.convert("RGB")
        inputs = processor(images=rgb_image, return_tensors="pt")

        with torch.no_grad():
            outputs = model(**inputs)
            probs = torch.softmax(outputs.logits, dim=-1)[0]

        top_probs, top_indices = torch.topk(probs, k=min(top_k, probs.shape[0]))
        id2label = model.config.id2label
        predictions: List[DiseasePrediction] = []

        for score, idx in zip(top_probs.tolist(), top_indices.tolist()):
            raw_label = str(id2label.get(idx, f"class_{idx}"))
            crop_name, disease_name, is_healthy = parse_plant_label(raw_label)
            pathogen_type = infer_pathogen_type(disease_name, is_healthy)
            predictions.append(
                DiseasePrediction(
                    raw_label=raw_label,
                    crop=crop_name,
                    disease=disease_name,
                    is_healthy=is_healthy,
                    confidence=round(float(score), 4),
                    pathogen_type=pathogen_type,
                )
            )
        return predictions

    def analyze_leaf_regions(
        self, image: Image.Image, is_healthy: bool
    ) -> Tuple[LeafHealthMetrics, Optional[BoundingBox], SeverityLevel]:
        """Analyze leaf color channels for chlorosis/necrosis and locate symptomatic region."""
        resized = image.convert("RGB").resize((224, 224))
        arr = np.asarray(resized, dtype=np.float32)
        r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

        # Exclude near-white/near-black background pixels
        brightness = (r + g + b) / 3.0
        leaf_mask = (brightness > 25) & (brightness < 242)
        total_leaf_px = int(np.sum(leaf_mask))
        if total_leaf_px < 100:
            leaf_mask = np.ones_like(brightness, dtype=bool)
            total_leaf_px = int(leaf_mask.size)

        # Healthy green vegetation heuristic
        green_mask = leaf_mask & (g > r + 8) & (g > b + 8)
        # Chlorosis (yellowing): high R & G, low B
        chlorosis_mask = leaf_mask & (r > 120) & (g > 110) & (b < 95) & (np.abs(r - g) < 55)
        # Necrotic / dark lesion spots: brownish/dark/rusty
        lesion_mask = leaf_mask & (~green_mask) & ((r > g + 10) | (brightness < 85))

        green_ratio = round(float(np.sum(green_mask)) / total_leaf_px * 100.0, 2)
        chlorosis_ratio = round(float(np.sum(chlorosis_mask)) / total_leaf_px * 100.0, 2)
        lesion_ratio = round(float(np.sum(lesion_mask)) / total_leaf_px * 100.0, 2)

        if is_healthy:
            severity_score = round(max(0.0, min(15.0, lesion_ratio * 0.25)), 2)
            severity_level: SeverityLevel = "Healthy"
            target_mask = green_mask if np.sum(green_mask) > 50 else leaf_mask
        else:
            combined_affected = min(100.0, lesion_ratio + chlorosis_ratio * 0.6)
            severity_score = round(max(12.0, combined_affected), 2)
            if severity_score < 22.0:
                severity_level = "Mild"
            elif severity_score < 45.0:
                severity_level = "Moderate"
            else:
                severity_level = "Severe"
            symptomatic = lesion_mask | chlorosis_mask
            target_mask = symptomatic if np.sum(symptomatic) > 40 else leaf_mask

        ys, xs = np.where(target_mask)
        bbox: Optional[BoundingBox] = None
        if len(xs) > 0 and len(ys) > 0:
            # Use 5th-95th percentile to avoid isolated outlier pixels
            x1 = float(np.percentile(xs, 5)) / 224.0
            y1 = float(np.percentile(ys, 5)) / 224.0
            x2 = float(np.percentile(xs, 95)) / 224.0
            y2 = float(np.percentile(ys, 95)) / 224.0
            if x2 > x1 + 0.04 and y2 > y1 + 0.04:
                bbox = BoundingBox(
                    x1=round(x1, 4),
                    y1=round(y1, 4),
                    x2=round(x2, 4),
                    y2=round(y2, 4),
                    width=round(x2 - x1, 4),
                    height=round(y2 - y1, 4),
                )

        metrics = LeafHealthMetrics(
            green_health_ratio=green_ratio,
            lesion_area_percent=lesion_ratio,
            chlorosis_percent=chlorosis_ratio,
            severity_score=severity_score,
        )
        return metrics, bbox, severity_level


plant_disease_service = PlantDiseaseService()
