from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends
from psycopg import Connection

from app.api.dependencies import require_institution_role
from app.db import get_connection
from app.schemas.educator import CohortLearningPathAssignment
from app.services.educator import assign_path_to_cohort, list_cohort_students

router = APIRouter(prefix="/educator", tags=["educator"])
DbConnection = Annotated[Connection, Depends(get_connection)]
Educator = Annotated[
    dict,
    Depends(require_institution_role("educator", "admin")),
]


@router.get("/cohorts/{cohort_id}/students")
def read_cohort_students(
    cohort_id: str,
    educator: Educator,
    connection: DbConnection,
) -> dict:
    return list_cohort_students(
        connection,
        educator["institution_id"],
        cohort_id,
    )


@router.put("/cohorts/{cohort_id}/learning-path")
def assign_learning_path(
    cohort_id: str,
    payload: CohortLearningPathAssignment,
    educator: Educator,
    connection: DbConnection,
) -> dict:
    return assign_path_to_cohort(
        connection,
        educator["institution_id"],
        cohort_id,
        payload.learning_path_id,
        UUID(str(educator["user"]["id"])),
    )
