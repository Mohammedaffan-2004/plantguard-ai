from typing import Dict, List
from app.schemas.diagnosis import AgronomicRecommendation, PathogenType, SeverityLevel

STANDARD_DISCLAIMER = (
    "PlantGuard AI provides visual leaf screening using deep learning and color-lesion analysis. "
    "It is an educational and agronomic decision-support tool, not a substitute for laboratory PCR/culture "
    "diagnostics. Consult your local agricultural extension office before applying regulated pesticides."
)

PATHOGEN_GUIDANCE: Dict[PathogenType, Dict[str, object]] = {
    "Healthy": {
        "organic_remedies": [
            "No curative treatment required; maintain balanced compost or vermicompost nutrition.",
            "Apply preventive foliar seaweed extract or compost tea every 3-4 weeks to boost vigor.",
        ],
        "chemical_treatments": [
            "No fungicide or bactericide needed at this time.",
        ],
        "cultural_practices": [
            "Water at the root zone in the morning to keep foliage dry overnight.",
            "Maintain recommended plant spacing for optimal airflow and sunlight penetration.",
            "Inspect lower leaves weekly for early signs of spots, curling, or pests.",
        ],
        "spread_warnings": [
            "Plant appears healthy; continue routine scouting to catch early stress.",
        ],
        "quarantine_advice": "No quarantine needed. Safe to keep in main growing area.",
    },
    "Fungal": {
        "organic_remedies": [
            "Apply cold-pressed Neem oil (1-2% solution) or potassium bicarbonate spray on both leaf surfaces.",
            "Use biological fungicides containing Bacillus subtilis or Trichoderma harzianum.",
        ],
        "chemical_treatments": [
            "Apply broad-spectrum protectant fungicides such as Copper Hydroxide or Chlorothalonil as per label.",
            "For severe outbreaks, rotate systemic fungicides (e.g., Azoxystrobin or Myclobutanil) to prevent resistance.",
        ],
        "cultural_practices": [
            "Prune and destroy heavily infected leaves immediately (do not compost diseased foliage).",
            "Switch from overhead sprinklers to drip irrigation to reduce leaf wetness duration.",
            "Sanitize pruning shears with 70% isopropyl alcohol between plants.",
        ],
        "spread_warnings": [
            "Fungal spores spread rapidly via wind, rain splash, and wet tools.",
        ],
        "quarantine_advice": "Isolate potted plants or flag affected rows; avoid working in wet fields.",
    },
    "Bacterial": {
        "organic_remedies": [
            "Spray OMRI-listed Copper Octanoate (copper soap) early in the disease cycle.",
            "Apply beneficial Bacillus amyloliquefaciens foliar bio-protectant.",
        ],
        "chemical_treatments": [
            "Use fixed copper + mancozeb tank-mixes where permitted by local agricultural guidelines.",
            "Note: Standard fungicides do not cure bacterial infections; focus on copper-based bactericides.",
        ],
        "cultural_practices": [
            "Remove and bag symptomatic leaves; never handle wet plants to prevent bacterial ooze spread.",
            "Use certified disease-free seeds/transplants and practice a 2-3 year crop rotation.",
            "Avoid high-nitrogen over-fertilization which produces soft, susceptible tissue.",
        ],
        "spread_warnings": [
            "High risk of mechanical transmission via hands, tools, and splashing irrigation water.",
        ],
        "quarantine_advice": "Quarantine affected plants immediately and disinfect all nearby stakes/tools.",
    },
    "Viral": {
        "organic_remedies": [
            "Control insect vectors (whiteflies, aphids, thrips) using Neem oil or insecticidal soap.",
            "Use yellow/blue sticky traps around the crop canopy to monitor and reduce vector populations.",
        ],
        "chemical_treatments": [
            "No chemical cure exists for plant viruses; management targets insect vectors only.",
            "Apply targeted vector control (e.g., Imidacloprid or Pyrethrin) only if vector thresholds are exceeded.",
        ],
        "cultural_practices": [
            "Rogue (remove and destroy) severely infected plants promptly to protect healthy neighbors.",
            "Remove nearby weed hosts that harbor viruses and vectors.",
            "Wash hands with soap and milk/trisodium phosphate before handling healthy solanaceous crops.",
        ],
        "spread_warnings": [
            "Viruses spread permanently through sap contact and piercing-sucking insects.",
        ],
        "quarantine_advice": "Immediate physical removal of infected plants is strongly recommended.",
    },
    "Oomycete": {
        "organic_remedies": [
            "Apply preventive copper-based sprays before cool, humid weather arrives.",
            "Remove lower foliage touching soil to block soil-borne sporangia splash.",
        ],
        "chemical_treatments": [
            "Apply targeted oomycete fungicides (e.g., Metalaxyl-M, Mandipropamid, or Cymoxanil) promptly.",
            "Alternate FRAC groups every 7-10 days during high-humidity blight weather.",
        ],
        "cultural_practices": [
            "Eliminate volunteer potato/tomato plants and cull piles near the field.",
            "Ensure well-drained soil beds and maximize canopy ventilation.",
        ],
        "spread_warnings": [
            "CRITICAL: Late blight / oomycetes can defoliate entire crops within days under cool, wet conditions.",
        ],
        "quarantine_advice": "Urgent containment required; notify neighboring growers if field-scale.",
    },
    "Pest / Mite": {
        "organic_remedies": [
            "Spray strong jets of water on leaf undersides to dislodge mites, followed by Neem oil or horticultural oil.",
            "Release predatory mites (Phytoseiulus persimilis) in greenhouse or high-tunnel settings.",
        ],
        "chemical_treatments": [
            "Use selective miticides (e.g., Abamectin or Spiromesifen) targeting underside foliage.",
            "Avoid broad-spectrum pyrethroids that wipe out natural mite predators.",
        ],
        "cultural_practices": [
            "Reduce plant drought stress and dust on leaves, which accelerate spider mite reproduction.",
            "Inspect undersides of leaves with a 10x hand lens weekly.",
        ],
        "spread_warnings": [
            "Mites multiply rapidly in hot, dry weather and drift on air currents.",
        ],
        "quarantine_advice": "Isolate infested plants and mist surrounding healthy foliage to deter spread.",
    },
    "Unknown": {
        "organic_remedies": [
            "Apply gentle compost tea or kelp foliar feed while monitoring symptom progression.",
        ],
        "chemical_treatments": [
            "Avoid blind chemical application until the exact causal agent is confirmed.",
        ],
        "cultural_practices": [
            "Check soil moisture, pH, and root health to rule out abiotic nutrient or water stress.",
            "Capture another clear close-up photo in bright daylight for re-evaluation.",
        ],
        "spread_warnings": [
            "Monitor nearby plants for 5-7 days for similar lesions.",
        ],
        "quarantine_advice": "Keep under observation away from high-value crops if symptoms worsen.",
    },
}


class RecommendationService:
    """Builds crop- and pathogen-specific agronomic treatment recommendations."""

    def build_recommendations(
        self,
        crop_name: str,
        disease_name: str,
        pathogen_type: PathogenType,
        severity_level: SeverityLevel,
    ) -> AgronomicRecommendation:
        template = PATHOGEN_GUIDANCE.get(pathogen_type, PATHOGEN_GUIDANCE["Unknown"])
        organic = list(template["organic_remedies"])  # type: ignore[arg-type]
        chemical = list(template["chemical_treatments"])  # type: ignore[arg-type]
        cultural = list(template["cultural_practices"])  # type: ignore[arg-type]
        warnings = list(template["spread_warnings"])  # type: ignore[arg-type]
        quarantine = str(template["quarantine_advice"])

        if severity_level == "Severe" and pathogen_type != "Healthy":
            warnings.insert(
                0,
                f"Severe {disease_name} infection detected on {crop_name}. Immediate intervention "
                "or removal of heavily necrotic foliage is advised.",
            )

        return AgronomicRecommendation(
            pathogen_type=pathogen_type,
            organic_remedies=organic,
            chemical_treatments=chemical,
            cultural_practices=cultural,
            spread_warnings=warnings,
            quarantine_advice=quarantine,
            disclaimer=STANDARD_DISCLAIMER,
        )


recommendation_service = RecommendationService()
