from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.api.diagnoses import router as diagnoses_router
from app.api.health import router as health_router
from app.core.config import get_settings
from app.core.database import db_manager
from app.core.logging import setup_logging

settings = get_settings()
setup_logging(settings.log_level)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_: FastAPI):
    logger.info("Starting %s (%s)...", settings.app_name, settings.app_env)
    await db_manager.connect()
    yield
    await db_manager.disconnect()
    logger.info("Stopped %s.", settings.app_name)


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.app_name,
        description="AI-Based Plant Disease Prediction & Agronomic Treatment System",
        version="1.0.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_origin_regex=r"https://.*\.vercel\.app",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(_: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled server error: %s", exc)
        return JSONResponse(
            status_code=500,
            content={"detail": "An unexpected internal error occurred."},
        )

    app.mount("/uploads", StaticFiles(directory=str(settings.upload_path)), name="uploads")
    app.include_router(health_router, prefix=settings.api_v1_prefix)
    app.include_router(diagnoses_router, prefix=settings.api_v1_prefix)
    return app


app = create_app()
