from fastapi import APIRouter, Request

from app.core.supabase import SupabaseRestClient
from app.schemas.api_schemas import HealthResponse

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse)
def get_health(request: Request) -> HealthResponse:
    """
    Health-check endpoint verifying FastAPI liveness and honest Supabase
    connection & migration readiness without exposing secrets.
    """
    settings = request.app.state.settings
    db: SupabaseRestClient = request.app.state.supabase
    status_info = db.check_connection_status()

    return HealthResponse(
        status="ok",
        service="finacate-api",
        environment=settings.app_env,
        supabase_configured=status_info["supabase_configured"],
        supabase_connected=status_info["supabase_connected"],
        supabase_state=status_info["supabase_state"],
        missing_tables=status_info["missing_tables"],
        detail=status_info["detail"],
    )
