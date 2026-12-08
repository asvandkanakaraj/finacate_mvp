from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from psycopg import Connection
from psycopg import Error as PsycopgError

from app.db import get_connection

router = APIRouter(tags=["health"])
DbConnection = Annotated[Connection, Depends(get_connection)]


@router.get("/live")
def liveness() -> dict[str, str]:
    return {"status": "ok"}


@router.get("/ready")
def readiness(connection: DbConnection) -> dict[str, str]:
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
    except PsycopgError as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database is unavailable.",
        ) from error
    return {"status": "ready"}
