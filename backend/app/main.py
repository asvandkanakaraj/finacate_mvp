from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import educator, health, students
from app.core.config import Settings, get_settings
from app.core.supabase import SupabaseRestClient


def create_app(
    settings: Settings | None = None,
    supabase_client: SupabaseRestClient | None = None,
) -> FastAPI:
    """Factory creating the Finacate FastAPI application."""
    app_settings = settings or get_settings()

    app = FastAPI(
        title="Finacate Financial Capability API",
        description=(
            "B2B campus financial literacy backend for student progression, "
            "comprehension assessments, guided decision practice, and institutional cohorts."
        ),
        version="1.0.0",
    )

    app.state.settings = app_settings
    app.state.supabase = supabase_client or SupabaseRestClient(app_settings)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=app_settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )

    app.include_router(health.router)
    app.include_router(students.router)
    app.include_router(educator.router)

    return app


app = create_app()
