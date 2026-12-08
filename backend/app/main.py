from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from app.api.routes import (
    assessments,
    auth,
    educator,
    health,
    learning,
    market,
    notifications,
    portfolio,
    student,
)
from app.core.config import Settings, get_settings


def create_app(settings: Settings | None = None) -> FastAPI:
    app_settings = settings or get_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        app_settings.validate_runtime()
        app.state.settings = app_settings
        pool = ConnectionPool(
            conninfo=app_settings.database_url.get_secret_value(),
            min_size=1,
            max_size=10,
            kwargs={"row_factory": dict_row},
            open=False,
        )
        try:
            pool.open()
            pool.wait(timeout=10)
            app.state.db_pool = pool
            yield
        finally:
            pool.close()

    app = FastAPI(
        title="Finacate API",
        version="1.0.0",
        lifespan=lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=app_settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        allow_headers=["Authorization", "Content-Type", "Idempotency-Key", "X-Institution-ID"],
    )
    app.include_router(health.router, prefix="/health")
    app.include_router(auth.router, prefix="/api/v1")
    app.include_router(learning.router, prefix="/api/v1")
    app.include_router(assessments.router, prefix="/api/v1")
    app.include_router(portfolio.router, prefix="/api/v1")
    app.include_router(market.router, prefix="/api/v1")
    app.include_router(educator.router, prefix="/api/v1")
    app.include_router(notifications.router, prefix="/api/v1")
    app.include_router(student.router, prefix="/api/v1")
    return app


app = create_app()
