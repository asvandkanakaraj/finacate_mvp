from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends
from psycopg import Connection

from app.api.dependencies import CurrentUser
from app.db import get_connection
from app.services.rewards import get_achievements, get_daily_tasks

router = APIRouter(prefix="/students/me", tags=["student"])
DbConnection = Annotated[Connection, Depends(get_connection)]


@router.get("/daily-tasks")
def read_daily_tasks(
    current_user: CurrentUser,
    connection: DbConnection,
) -> list[dict]:
    return get_daily_tasks(
        connection,
        UUID(str(current_user["id"])),
    )


@router.get("/achievements")
def read_achievements(
    current_user: CurrentUser,
    connection: DbConnection,
) -> list[dict]:
    return get_achievements(
        connection,
        UUID(str(current_user["id"])),
    )


@router.get("/summary")
def read_student_summary(
    current_user: CurrentUser,
    connection: DbConnection,
) -> dict:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT
              COALESCE((SELECT sum(points) FROM xp_events WHERE user_id = %s), 0)
                AS xp,
              count(*) FILTER (WHERE lesson_completed)::integer
                AS lessons_completed,
              count(*) FILTER (WHERE mastery = 'mastered')::integer
                AS topics_mastered,
              COALESCE(round(avg(best_score_percent)), 0)::integer
                AS average_assessment_score
            FROM topic_progress
            WHERE user_id = %s
            """,
            (current_user["id"], current_user["id"]),
        )
        return cursor.fetchone()
