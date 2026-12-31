import logging
import sqlite3
from typing import Optional
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from app.core.config import get_settings

logger = logging.getLogger(__name__)


class DatabaseManager:
    """Manages MongoDB (when configured) with automatic SQLite local fallback."""

    client: Optional[AsyncIOMotorClient] = None
    db: Optional[AsyncIOMotorDatabase] = None
    sqlite_conn: Optional[sqlite3.Connection] = None
    backend_mode: str = "sqlite"

    async def connect(self) -> None:
        settings = get_settings()
        self._init_sqlite(settings.sqlite_path)

        if not settings.mongodb_uri:
            logger.info("MONGODB_URI not set. Using local SQLite database at %s.", settings.sqlite_path)
            self.backend_mode = "sqlite"
            return

        try:
            self.client = AsyncIOMotorClient(settings.mongodb_uri, serverSelectionTimeoutMS=4000)
            await self.client.admin.command("ping")
            self.db = self.client[settings.mongodb_db_name]
            self.backend_mode = "mongodb"
            logger.info("Connected to MongoDB database '%s'.", settings.mongodb_db_name)
        except Exception as exc:
            logger.warning("MongoDB unavailable (%s). Falling back to local SQLite.", exc)
            if self.client is not None:
                self.client.close()
                self.client = None
                self.db = None
            self.backend_mode = "sqlite"

    def _init_sqlite(self, db_path) -> None:
        self.sqlite_conn = sqlite3.connect(str(db_path), check_same_thread=False)
        self.sqlite_conn.row_factory = sqlite3.Row
        self.sqlite_conn.execute(
            """
            CREATE TABLE IF NOT EXISTS diagnoses (
                diagnosis_id TEXT PRIMARY KEY,
                image_url TEXT NOT NULL,
                crop_name TEXT NOT NULL,
                disease_name TEXT NOT NULL,
                is_healthy INTEGER NOT NULL,
                severity_level TEXT NOT NULL,
                confidence_score REAL NOT NULL,
                pathogen_type TEXT NOT NULL,
                uncertainty_warning TEXT,
                clinical_summary TEXT NOT NULL,
                top_predictions_json TEXT NOT NULL,
                leaf_metrics_json TEXT NOT NULL,
                lesion_bbox_json TEXT,
                recommendations_json TEXT NOT NULL,
                model_info_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        self.sqlite_conn.commit()

    async def disconnect(self) -> None:
        if self.client is not None:
            self.client.close()
            self.client = None
            self.db = None
        if self.sqlite_conn is not None:
            self.sqlite_conn.close()
            self.sqlite_conn = None
        logger.info("Closed database connections.")

    async def ping(self) -> str:
        if self.backend_mode == "mongodb" and self.client is not None:
            try:
                await self.client.admin.command("ping")
                return "mongodb_connected"
            except Exception as exc:
                logger.warning("MongoDB ping failed: %s", exc)
                return "mongodb_unreachable"
        if self.sqlite_conn is not None:
            return "sqlite_connected"
        return "disconnected"


db_manager = DatabaseManager()
