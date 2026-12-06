from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends
from psycopg import Connection

from app.api.dependencies import CurrentUser
from app.db import get_connection
from app.schemas.market import MarketScenarioSelection
from app.services.market import (
    add_to_watchlist,
    get_watchlist,
    list_scenarios,
    remove_from_watchlist,
    set_user_scenario,
)

router = APIRouter(prefix="/market", tags=["market"])
DbConnection = Annotated[Connection, Depends(get_connection)]


@router.get("/scenarios")
def read_market_scenarios(
    _: CurrentUser,
    connection: DbConnection,
) -> list[dict]:
    return list_scenarios(connection)


@router.put("/scenario")
def update_market_scenario(
    payload: MarketScenarioSelection,
    current_user: CurrentUser,
    connection: DbConnection,
) -> dict:
    return set_user_scenario(
        connection,
        UUID(str(current_user["id"])),
        payload.scenario_id,
    )


@router.get("/watchlist")
def read_watchlist(
    current_user: CurrentUser,
    connection: DbConnection,
) -> list[dict]:
    return get_watchlist(connection, UUID(str(current_user["id"])))


@router.put("/watchlist/{instrument_id}")
def watch_stock(
    instrument_id: str,
    current_user: CurrentUser,
    connection: DbConnection,
) -> dict:
    return add_to_watchlist(
        connection,
        UUID(str(current_user["id"])),
        instrument_id,
    )


@router.delete("/watchlist/{instrument_id}")
def unwatch_stock(
    instrument_id: str,
    current_user: CurrentUser,
    connection: DbConnection,
) -> dict:
    return remove_from_watchlist(
        connection,
        UUID(str(current_user["id"])),
        instrument_id,
    )
