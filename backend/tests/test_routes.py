from pydantic import SecretStr

from app.core.config import Settings
from app.main import create_app


def test_application_registers_all_api_domains() -> None:
    app = create_app(
        Settings(
            database_url=SecretStr("postgresql://unused"),
            jwt_secret_key=SecretStr("x" * 48),
        )
    )
    paths = set(app.openapi()["paths"])

    assert "/health/live" in paths
    assert "/health/ready" in paths
    assert "/api/v1/auth/login" in paths
    assert "/api/v1/learning/paths" in paths
    assert "/api/v1/assessments/{assessment_id}/attempts" in paths
    assert "/api/v1/portfolio/orders" in paths
    assert "/api/v1/market/instruments/{instrument_id}/history" in paths
    assert "/api/v1/educator/cohorts/{cohort_id}/students" in paths
    assert "/api/v1/notifications" in paths
    assert "/api/v1/students/me/daily-tasks" in paths
