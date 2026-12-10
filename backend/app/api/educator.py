from fastapi import APIRouter, Depends, Request

from app.schemas.api_schemas import (
    AssignCohortPathRequest,
    EducatorCohortDashboardResponse,
)
from app.services.finacate_service import FinacateService

router = APIRouter(prefix="/api/educator", tags=["Educator"])


def get_service(request: Request) -> FinacateService:
    return FinacateService(request.app.state.supabase)


@router.get(
    "/cohorts/{cohort_id}",
    response_model=EducatorCohortDashboardResponse,
)
def read_cohort_dashboard(
    cohort_id: str,
    service: FinacateService = Depends(get_service),
) -> EducatorCohortDashboardResponse:
    return service.get_cohort_dashboard(cohort_id)


@router.patch(
    "/cohorts/{cohort_id}/learning-path",
    response_model=EducatorCohortDashboardResponse,
)
def update_cohort_learning_path(
    cohort_id: str,
    body: AssignCohortPathRequest,
    service: FinacateService = Depends(get_service),
) -> EducatorCohortDashboardResponse:
    return service.assign_cohort_learning_path(cohort_id, body.learning_path_id)
