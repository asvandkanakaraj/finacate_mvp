from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Header, Query
from psycopg import Connection

from app.api.dependencies import CurrentUser
from app.db import get_connection
from app.schemas.portfolio import (
    OrderRequest,
    PortfolioResponse,
    SipCreateRequest,
    SipStatusRequest,
)
from app.services.portfolio import (
    create_sip,
    execute_order,
    get_portfolio,
    get_instrument_history,
    list_instruments,
    simulate_sip_contribution,
    update_sip_status,
)

router = APIRouter(tags=["portfolio"])
DbConnection = Annotated[Connection, Depends(get_connection)]


@router.get("/market/instruments")
def read_instruments(
    current_user: CurrentUser,
    connection: DbConnection,
    asset_type: Annotated[
        Literal["stock", "fund", "index"] | None, Query()
    ] = None,
) -> list[dict]:
    return list_instruments(connection, current_user["id"], asset_type)


@router.get("/market/instruments/{instrument_id}/history")
def read_instrument_history(
    instrument_id: str,
    _: CurrentUser,
    connection: DbConnection,
    days: Annotated[int, Query(ge=1, le=365)] = 180,
) -> list[dict]:
    return get_instrument_history(connection, instrument_id, days)


@router.get("/portfolio", response_model=PortfolioResponse)
def read_portfolio(
    current_user: CurrentUser,
    connection: DbConnection,
) -> dict:
    return get_portfolio(connection, current_user["id"])


@router.post("/portfolio/orders")
def place_order(
    payload: OrderRequest,
    current_user: CurrentUser,
    connection: DbConnection,
    idempotency_key: Annotated[
        str, Header(alias="Idempotency-Key", min_length=8, max_length=128)
    ],
) -> dict:
    return execute_order(
        connection,
        current_user["id"],
        payload,
        idempotency_key,
    )


@router.post("/portfolio/sips")
def start_sip(
    payload: SipCreateRequest,
    current_user: CurrentUser,
    connection: DbConnection,
    idempotency_key: Annotated[
        str, Header(alias="Idempotency-Key", min_length=8, max_length=128)
    ],
) -> dict:
    return create_sip(
        connection,
        current_user["id"],
        payload,
        idempotency_key,
    )


@router.post("/portfolio/sips/{plan_id}/contributions")
def contribute_to_sip(
    plan_id: UUID,
    current_user: CurrentUser,
    connection: DbConnection,
    idempotency_key: Annotated[
        str, Header(alias="Idempotency-Key", min_length=8, max_length=128)
    ],
) -> dict:
    return simulate_sip_contribution(
        connection,
        current_user["id"],
        plan_id,
        idempotency_key,
    )


@router.patch("/portfolio/sips/{plan_id}")
def change_sip_status(
    plan_id: UUID,
    payload: SipStatusRequest,
    current_user: CurrentUser,
    connection: DbConnection,
) -> dict:
    return update_sip_status(
        connection,
        current_user["id"],
        plan_id,
        payload.status,
    )
