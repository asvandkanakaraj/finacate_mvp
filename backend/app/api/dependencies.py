from collections.abc import Callable
from typing import Annotated
from uuid import UUID

import jwt
from fastapi import Depends, Header, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from psycopg import Connection

from app.core.security import decode_access_token
from app.db import get_connection
from app.repositories.auth import find_active_user

bearer_scheme = HTTPBearer(auto_error=False)
DbConnection = Annotated[Connection, Depends(get_connection)]


def get_current_user(
    request: Request,
    credentials: Annotated[
        HTTPAuthorizationCredentials | None, Depends(bearer_scheme)
    ],
    connection: DbConnection,
) -> dict:
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication is required.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        user_id = decode_access_token(
            credentials.credentials,
            request.app.state.settings,
        )
    except (jwt.InvalidTokenError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access token.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from None

    user = find_active_user(connection, user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access token.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


def require_institution_role(*allowed_roles: str) -> Callable:
    def dependency(
        institution_id: Annotated[str, Header(alias="X-Institution-ID")],
        current_user: Annotated[dict, Depends(get_current_user)],
        connection: DbConnection,
    ) -> dict:
        with connection.cursor() as cursor:
            cursor.execute(
                """
                SELECT role
                FROM institution_memberships
                WHERE institution_id = %s AND user_id = %s
                """,
                (institution_id, current_user["id"]),
            )
            membership = cursor.fetchone()

        if membership is None or membership["role"] not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have the required institution role.",
            )
        return {
            "user": current_user,
            "institution_id": institution_id,
            "role": membership["role"],
        }

    return dependency


CurrentUser = Annotated[dict, Depends(get_current_user)]
