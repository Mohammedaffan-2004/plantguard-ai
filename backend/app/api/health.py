from datetime import datetime, timezone
from fastapi import APIRouter
from app.core.config import get_settings
from app.core.database import db_manager
from app.schemas.health import HealthResponse

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    settings = get_settings()
    db_status = await db_manager.ping()
    return HealthResponse(
        status="ok",
        app_name=settings.app_name,
        environment=settings.app_env,
        database=db_status,
        timestamp=datetime.now(timezone.utc).isoformat(),
    )
