from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends
from psycopg import Connection

from app.api.dependencies import CurrentUser
from app.db import get_connection
from app.schemas.learning import (
    LessonCompletionResponse,
    LessonStepProgress,
    TopicProgressResponse,
)
from app.services.learning import (
    complete_lesson,
    get_path,
    get_topic,
    get_user_progress,
    list_paths,
    update_lesson_progress,
)

router = APIRouter(prefix="/learning", tags=["learning"])
DbConnection = Annotated[Connection, Depends(get_connection)]


@router.get("/paths")
def read_paths(
    _: CurrentUser,
    connection: DbConnection,
) -> list[dict]:
    return list_paths(connection)


@router.get("/paths/{path_id}")
def read_path(
    path_id: str,
    _: CurrentUser,
    connection: DbConnection,
) -> dict:
    return get_path(connection, path_id)


@router.get("/topics/{topic_id}")
def read_topic(
    topic_id: str,
    current_user: CurrentUser,
    connection: DbConnection,
) -> dict:
    return get_topic(connection, current_user["id"], topic_id)


@router.get("/me/progress", response_model=list[TopicProgressResponse])
def read_my_progress(
    current_user: CurrentUser,
    connection: DbConnection,
) -> list[dict]:
    return get_user_progress(connection, UUID(str(current_user["id"])))


@router.put(
    "/topics/{topic_id}/progress",
    response_model=TopicProgressResponse,
)
def save_lesson_progress(
    topic_id: str,
    payload: LessonStepProgress,
    current_user: CurrentUser,
    connection: DbConnection,
) -> dict:
    return update_lesson_progress(
        connection,
        current_user["id"],
        topic_id,
        payload.current_step_index,
    )


@router.post(
    "/topics/{topic_id}/complete",
    response_model=LessonCompletionResponse,
)
def finish_lesson(
    topic_id: str,
    current_user: CurrentUser,
    connection: DbConnection,
) -> dict:
    return complete_lesson(connection, current_user["id"], topic_id)
