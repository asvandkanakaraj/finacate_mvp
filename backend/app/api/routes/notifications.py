from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from psycopg import Connection

from app.api.dependencies import CurrentUser
from app.db import get_connection
from app.services.notifications import list_notifications, mark_notifications_read

router = APIRouter(prefix="/notifications", tags=["notifications"])
DbConnection = Annotated[Connection, Depends(get_connection)]


@router.get("")
def read_notifications(
    current_user: CurrentUser,
    connection: DbConnection,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
) -> list[dict]:
    return list_notifications(
        connection,
        UUID(str(current_user["id"])),
        limit,
    )


@router.post("/read-all")
def read_all_notifications(
    current_user: CurrentUser,
    connection: DbConnection,
) -> dict[str, int]:
    changed = mark_notifications_read(
        connection,
        UUID(str(current_user["id"])),
    )
    return {"updated_count": changed}
