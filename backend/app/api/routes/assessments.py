from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends
from psycopg import Connection

from app.api.dependencies import CurrentUser
from app.db import get_connection
from app.schemas.assessments import AssessmentResult, AssessmentSubmission
from app.services.assessments import get_assessment, submit_assessment

router = APIRouter(prefix="/assessments", tags=["assessments"])
DbConnection = Annotated[Connection, Depends(get_connection)]


@router.get("/{assessment_id}")
def read_assessment(
    assessment_id: str,
    current_user: CurrentUser,
    connection: DbConnection,
) -> dict:
    return get_assessment(
        connection,
        current_user["id"],
        assessment_id,
    )


@router.post("/{assessment_id}/attempts", response_model=AssessmentResult)
def create_attempt(
    assessment_id: str,
    payload: AssessmentSubmission,
    current_user: CurrentUser,
    connection: DbConnection,
) -> dict:
    return submit_assessment(
        connection,
        UUID(str(current_user["id"])),
        assessment_id,
        payload,
    )
