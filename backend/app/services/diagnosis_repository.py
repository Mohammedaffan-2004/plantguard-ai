import json
from collections import Counter, defaultdict
from typing import List, Optional
from app.core.database import db_manager
from app.schemas.diagnosis import (
    AgronomicRecommendation,
    AnalyticsSummary,
    BoundingBox,
    CropCount,
    DailyActivityPoint,
    DiagnosisRecord,
    DiseasePrediction,
    LeafHealthMetrics,
    ModelInfo,
    PathogenCount,
    SeverityCount,
)


class DiagnosisRepository:
    """Persists and queries plant disease diagnoses across MongoDB or local SQLite fallback."""

    COLLECTION = "diagnoses"

    async def save(self, record: DiagnosisRecord) -> DiagnosisRecord:
        if db_manager.backend_mode == "mongodb" and db_manager.db is not None:
            doc = record.model_dump()
            await db_manager.db[self.COLLECTION].insert_one(doc)
            return record

        if db_manager.sqlite_conn is not None:
            db_manager.sqlite_conn.execute(
                """
                INSERT INTO diagnoses (
                    diagnosis_id, image_url, crop_name, disease_name, is_healthy,
                    severity_level, confidence_score, pathogen_type, uncertainty_warning,
                    clinical_summary, top_predictions_json, leaf_metrics_json,
                    lesion_bbox_json, recommendations_json, model_info_json, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    record.diagnosis_id,
                    record.image_url,
                    record.crop_name,
                    record.disease_name,
                    1 if record.is_healthy else 0,
                    record.severity_level,
                    record.confidence_score,
                    record.pathogen_type,
                    record.uncertainty_warning,
                    record.clinical_summary,
                    json.dumps([p.model_dump() for p in record.top_predictions]),
                    json.dumps(record.leaf_metrics.model_dump()),
                    json.dumps(record.lesion_bbox.model_dump()) if record.lesion_bbox else None,
                    json.dumps(record.recommendations.model_dump()),
                    json.dumps(record.model_info.model_dump()),
                    record.created_at,
                ),
            )
            db_manager.sqlite_conn.commit()
        return record

    async def list_all(
        self,
        severity: Optional[str] = None,
        crop: Optional[str] = None,
        limit: int = 100,
    ) -> List[DiagnosisRecord]:
        if db_manager.backend_mode == "mongodb" and db_manager.db is not None:
            query = {}
            if severity:
                query["severity_level"] = severity
            if crop:
                query["crop_name"] = crop
            cursor = (
                db_manager.db[self.COLLECTION]
                .find(query, {"_id": 0})
                .sort("created_at", -1)
                .limit(limit)
            )
            docs = await cursor.to_list(length=limit)
            return [DiagnosisRecord(**doc) for doc in docs]

        if db_manager.sqlite_conn is None:
            return []

        sql = "SELECT * FROM diagnoses WHERE 1=1"
        params: list = []
        if severity:
            sql += " AND severity_level = ?"
            params.append(severity)
        if crop:
            sql += " AND crop_name = ?"
            params.append(crop)
        sql += " ORDER BY created_at DESC LIMIT ?"
        params.append(limit)

        rows = db_manager.sqlite_conn.execute(sql, params).fetchall()
        return [self._row_to_record(row) for row in rows]

    async def get_by_id(self, diagnosis_id: str) -> Optional[DiagnosisRecord]:
        if db_manager.backend_mode == "mongodb" and db_manager.db is not None:
            doc = await db_manager.db[self.COLLECTION].find_one(
                {"diagnosis_id": diagnosis_id}, {"_id": 0}
            )
            return DiagnosisRecord(**doc) if doc else None

        if db_manager.sqlite_conn is None:
            return None

        row = db_manager.sqlite_conn.execute(
            "SELECT * FROM diagnoses WHERE diagnosis_id = ?", (diagnosis_id,)
        ).fetchone()
        return self._row_to_record(row) if row else None

    async def delete_by_id(self, diagnosis_id: str) -> bool:
        if db_manager.backend_mode == "mongodb" and db_manager.db is not None:
            res = await db_manager.db[self.COLLECTION].delete_one({"diagnosis_id": diagnosis_id})
            return res.deleted_count > 0

        if db_manager.sqlite_conn is None:
            return False

        cur = db_manager.sqlite_conn.execute(
            "DELETE FROM diagnoses WHERE diagnosis_id = ?", (diagnosis_id,)
        )
        db_manager.sqlite_conn.commit()
        return cur.rowcount > 0

    async def get_analytics(self) -> AnalyticsSummary:
        records = await self.list_all(limit=500)
        total = len(records)

        healthy_count = sum(1 for r in records if r.is_healthy)
        diseased_count = total - healthy_count
        severe_count = sum(1 for r in records if r.severity_level == "Severe")
        avg_conf = round(sum(r.confidence_score for r in records) / total, 4) if total else 0.0

        crop_counter = Counter(r.crop_name for r in records)
        crop_distribution = [
            CropCount(crop=crop, count=cnt) for crop, cnt in crop_counter.most_common()
        ]

        sev_counter = Counter(r.severity_level for r in records)
        severity_distribution = [
            SeverityCount(severity=sev, count=sev_counter.get(sev, 0))
            for sev in ("Healthy", "Mild", "Moderate", "Severe")
        ]

        path_counter = Counter(r.pathogen_type for r in records)
        pathogen_distribution = [
            PathogenCount(pathogen=p, count=cnt) for p, cnt in path_counter.most_common()
        ]

        daily: dict = defaultdict(lambda: {"healthy": 0, "diseased": 0, "total": 0})
        for r in records:
            day = r.created_at[:10]
            daily[day]["total"] += 1
            if r.is_healthy:
                daily[day]["healthy"] += 1
            else:
                daily[day]["diseased"] += 1

        recent_activity = [
            DailyActivityPoint(date=day, **counts) for day, counts in sorted(daily.items())[-14:]
        ]

        return AnalyticsSummary(
            total_diagnoses=total,
            healthy_count=healthy_count,
            diseased_count=diseased_count,
            severe_count=severe_count,
            average_confidence=avg_conf,
            crop_distribution=crop_distribution,
            severity_distribution=severity_distribution,
            pathogen_distribution=pathogen_distribution,
            recent_activity=recent_activity,
            recent_diagnoses=records[:6],
        )

    def _row_to_record(self, row) -> DiagnosisRecord:
        bbox_raw = row["lesion_bbox_json"]
        return DiagnosisRecord(
            diagnosis_id=row["diagnosis_id"],
            image_url=row["image_url"],
            crop_name=row["crop_name"],
            disease_name=row["disease_name"],
            is_healthy=bool(row["is_healthy"]),
            severity_level=row["severity_level"],
            confidence_score=row["confidence_score"],
            pathogen_type=row["pathogen_type"],
            uncertainty_warning=row["uncertainty_warning"],
            clinical_summary=row["clinical_summary"],
            top_predictions=[
                DiseasePrediction(**item) for item in json.loads(row["top_predictions_json"])
            ],
            leaf_metrics=LeafHealthMetrics(**json.loads(row["leaf_metrics_json"])),
            lesion_bbox=BoundingBox(**json.loads(bbox_raw)) if bbox_raw else None,
            recommendations=AgronomicRecommendation(**json.loads(row["recommendations_json"])),
            model_info=ModelInfo(**json.loads(row["model_info_json"])),
            created_at=row["created_at"],
        )


diagnosis_repository = DiagnosisRepository()
