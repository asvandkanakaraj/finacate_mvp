from fastapi import HTTPException, status
from psycopg import Connection

from app.core.config import Settings
from app.core.security import create_access_token, verify_password
from app.repositories.auth import find_user_by_email, list_memberships
from app.schemas.auth import AuthenticatedUser, LoginResponse


def login(
    connection: Connection,
    settings: Settings,
    email: str,
    password: str,
) -> LoginResponse:
    user = find_user_by_email(connection, email)
    if user is None or not verify_password(password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    memberships = list_memberships(connection, user["id"])
    if not memberships:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account is not associated with an institution.",
        )

    return LoginResponse(
        access_token=create_access_token(user["id"], settings),
        expires_in=settings.access_token_expire_minutes * 60,
        user=AuthenticatedUser(
            id=user["id"],
            email=user["email"],
            display_name=user["display_name"],
            selected_market_scenario=user["selected_market_scenario"],
            memberships=memberships,
        ),
    )
