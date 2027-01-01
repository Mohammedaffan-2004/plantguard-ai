from functools import lru_cache
from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env file."""

    app_name: str = "PlantGuard AI"
    app_env: str = "development"
    api_v1_prefix: str = "/api/v1"
    log_level: str = "INFO"

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173,https://plantguard-ai-flax.vercel.app"

    mongodb_uri: str = ""
    mongodb_db_name: str = "plantguard_ai"
    sqlite_db_path: str = "data/plantguard.db"
    upload_dir: str = "uploads"

    max_upload_mb: int = 10
    default_confidence_threshold: float = 0.35
    plant_disease_model_id: str = "linkanjarad/mobilenet_v2_1.0_224-plant-disease-identification"
    enable_heavy_torch_in_prod: bool = False

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def upload_path(self) -> Path:
        path = Path(self.upload_dir)
        path.mkdir(parents=True, exist_ok=True)
        return path

    @property
    def sqlite_path(self) -> Path:
        path = Path(self.sqlite_db_path)
        path.parent.mkdir(parents=True, exist_ok=True)
        return path


@lru_cache
def get_settings() -> Settings:
    return Settings()
