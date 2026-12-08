from typing import Annotated

from fastapi import APIRouter, Depends, Request
from psycopg import Connection

from app.api.dependencies import CurrentUser
from app.db import get_connection
from app.repositories.auth import list_memberships
from app.schemas.auth import AuthenticatedUser, LoginRequest, LoginResponse
from app.services.auth import login

router = APIRouter(prefix="/auth", tags=["authentication"])
DbConnection = Annotated[Connection, Depends(get_connection)]


@router.post("/login", response_model=LoginResponse)
def create_session(
    payload: LoginRequest,
    request: Request,
    connection: DbConnection,
) -> LoginResponse:
    return login(
        connection,
        request.app.state.settings,
        str(payload.email),
        payload.password,
    )


@router.get("/me", response_model=AuthenticatedUser)
def read_current_user(
    current_user: CurrentUser,
    connection: DbConnection,
) -> AuthenticatedUser:
    memberships = list_memberships(connection, current_user["id"])
    return AuthenticatedUser(
        id=current_user["id"],
        email=current_user["email"],
        display_name=current_user["display_name"],
        selected_market_scenario=current_user["selected_market_scenario"],
        memberships=memberships,
    )
