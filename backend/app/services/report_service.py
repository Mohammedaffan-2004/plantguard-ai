from fpdf import FPDF
from fpdf.enums import XPos, YPos
from app.schemas.diagnosis import DiagnosisRecord


def _safe_text(value: str) -> str:
    return value.encode("latin-1", errors="replace").decode("latin-1")


class ReportService:
    """Generates downloadable purple-themed PDF plant disease diagnostic reports using fpdf2."""

    def generate_diagnosis_pdf(self, record: DiagnosisRecord) -> bytes:
        pdf = FPDF()
        pdf.set_left_margin(14)
        pdf.set_right_margin(14)
        pdf.set_auto_page_break(auto=True, margin=15)
        pdf.add_page()

        # Royal Purple Header
        pdf.set_fill_color(124, 58, 237)
        pdf.rect(0, 0, 210, 28, "F")
        pdf.set_text_color(255, 255, 255)
        pdf.set_font("Helvetica", "B", 18)
        pdf.set_xy(14, 7)
        pdf.cell(
            0,
            8,
            "PlantGuard AI - Plant Disease Diagnostic Report",
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )
        pdf.set_font("Helvetica", "", 10)
        pdf.set_x(14)
        pdf.cell(
            0,
            6,
            "AI-Based Plant Pathology & Leaf Health Assessment System",
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )

        pdf.set_text_color(30, 22, 51)
        pdf.set_xy(14, 36)

        # 1. Diagnosis Summary
        pdf.set_font("Helvetica", "B", 12)
        pdf.cell(0, 8, "1. Diagnostic Summary", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.set_font("Helvetica", "", 10)
        rows = [
            ("Diagnosis ID", record.diagnosis_id),
            ("Date & Time (UTC)", record.created_at),
            ("Detected Crop", record.crop_name),
            ("Condition / Disease", record.disease_name),
            ("Pathogen Type", record.pathogen_type),
            ("Severity Level", record.severity_level),
            ("AI Confidence", f"{record.confidence_score * 100:.1f}%"),
            ("Green Foliage Ratio", f"{record.leaf_metrics.green_health_ratio:.1f}%"),
            ("Lesion / Spot Area", f"{record.leaf_metrics.lesion_area_percent:.1f}%"),
            ("Chlorosis (Yellowing)", f"{record.leaf_metrics.chlorosis_percent:.1f}%"),
            ("Classifier Model", record.model_info.classifier_model),
        ]
        for label, val in rows:
            pdf.set_x(14)
            pdf.set_font("Helvetica", "B", 10)
            pdf.cell(54, 7, _safe_text(f"{label}:"), border=0)
            pdf.set_font("Helvetica", "", 10)
            pdf.cell(0, 7, _safe_text(str(val)), new_x=XPos.LMARGIN, new_y=YPos.NEXT)

        pdf.ln(3)
        pdf.set_x(14)
        pdf.set_font("Helvetica", "B", 11)
        pdf.cell(0, 7, "Clinical Assessment", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.set_x(14)
        pdf.set_font("Helvetica", "", 10)
        pdf.multi_cell(0, 6, _safe_text(record.clinical_summary), new_x=XPos.LMARGIN, new_y=YPos.NEXT)

        if record.uncertainty_warning:
            pdf.ln(2)
            pdf.set_x(14)
            pdf.set_text_color(180, 83, 9)
            pdf.set_font("Helvetica", "B", 10)
            pdf.multi_cell(
                0,
                6,
                _safe_text(f"Note: {record.uncertainty_warning}"),
                new_x=XPos.LMARGIN,
                new_y=YPos.NEXT,
            )
            pdf.set_text_color(30, 22, 51)

        # 2. Top-3 Differential Diagnoses
        if record.top_predictions:
            pdf.ln(3)
            pdf.set_x(14)
            pdf.set_font("Helvetica", "B", 12)
            pdf.cell(0, 8, "2. Top Differential Predictions", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            pdf.set_font("Helvetica", "", 10)
            for idx, pred in enumerate(record.top_predictions, start=1):
                pdf.set_x(14)
                line = (
                    f"{idx}. {pred.crop} - {pred.disease} "
                    f"({pred.pathogen_type}) | Confidence: {pred.confidence * 100:.1f}%"
                )
                pdf.cell(0, 6, _safe_text(line), new_x=XPos.LMARGIN, new_y=YPos.NEXT)

        # 3. Treatment & Prevention Plan
        pdf.ln(3)
        pdf.set_x(14)
        pdf.set_font("Helvetica", "B", 12)
        pdf.cell(
            0,
            8,
            "3. Agronomic Treatment & Prevention Plan",
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )
        pdf.set_x(14)
        pdf.set_font("Helvetica", "B", 10)
        pdf.cell(0, 6, "Quarantine & Containment Advice:", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.set_x(14)
        pdf.set_font("Helvetica", "", 10)
        pdf.multi_cell(
            0,
            6,
            _safe_text(record.recommendations.quarantine_advice),
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )

        for section_title, items in [
            ("Organic & Bio-Control Remedies", record.recommendations.organic_remedies),
            ("Targeted Chemical Treatments", record.recommendations.chemical_treatments),
            ("Cultural & Preventive Practices", record.recommendations.cultural_practices),
            ("Spread & Risk Warnings", record.recommendations.spread_warnings),
        ]:
            if not items:
                continue
            pdf.ln(2)
            pdf.set_x(14)
            pdf.set_font("Helvetica", "B", 10)
            pdf.cell(0, 6, _safe_text(section_title + ":"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            pdf.set_font("Helvetica", "", 10)
            for item in items:
                pdf.set_x(16)
                pdf.multi_cell(0, 5.5, _safe_text(f"- {item}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)

        pdf.ln(4)
        pdf.set_x(14)
        pdf.set_font("Helvetica", "I", 8.5)
        pdf.set_text_color(100, 116, 139)
        pdf.multi_cell(
            0,
            5,
            _safe_text(f"Disclaimer: {record.recommendations.disclaimer}"),
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )

        return bytes(pdf.output())


report_service = ReportService()
