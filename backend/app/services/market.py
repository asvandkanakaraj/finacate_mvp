from uuid import UUID

from fastapi import HTTPException
from psycopg import Connection


def list_scenarios(connection: Connection) -> list[dict]:
    with connection.cursor() as cursor:
        cursor.execute(
            "SELECT id, name, description FROM market_scenarios ORDER BY name"
        )
        return cursor.fetchall()


def set_user_scenario(
    connection: Connection,
    user_id: UUID,
    scenario_id: str,
) -> dict:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            UPDATE users AS u
            SET selected_market_scenario = s.id
            FROM market_scenarios AS s
            WHERE u.id = %s
              AND u.deactivated_at IS NULL
              AND s.id = %s
            RETURNING u.selected_market_scenario
            """,
            (user_id, scenario_id),
        )
        selected = cursor.fetchone()
    if selected is None:
        raise HTTPException(status_code=404, detail="Market scenario not found.")
    return selected


def add_to_watchlist(
    connection: Connection,
    user_id: UUID,
    instrument_id: str,
) -> dict:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            INSERT INTO watchlist_items (user_id, instrument_id)
            SELECT %s, id
            FROM market_instruments
            WHERE id = %s AND is_active AND asset_type = 'stock'
            ON CONFLICT (user_id, instrument_id) DO NOTHING
            RETURNING user_id, instrument_id
            """,
            (user_id, instrument_id),
        )
        added = cursor.fetchone()
        if added is not None:
            return {"instrument_id": instrument_id, "watchlisted": True}
        cursor.execute(
            """
            SELECT 1
            FROM watchlist_items
            WHERE user_id = %s AND instrument_id = %s
            """,
            (user_id, instrument_id),
        )
        existing = cursor.fetchone()
    if existing is None:
        raise HTTPException(status_code=404, detail="Stock instrument not found.")
    return {"instrument_id": instrument_id, "watchlisted": True}


def remove_from_watchlist(
    connection: Connection,
    user_id: UUID,
    instrument_id: str,
) -> dict[str, str]:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            DELETE FROM watchlist_items
            WHERE user_id = %s AND instrument_id = %s
            """,
            (user_id, instrument_id),
        )
    return {"instrument_id": instrument_id, "watchlisted": False}


def get_watchlist(connection: Connection, user_id: UUID) -> list[dict]:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT i.id, i.symbol, i.name, i.category, i.base_price
            FROM watchlist_items AS w
            JOIN market_instruments AS i ON i.id = w.instrument_id
            WHERE w.user_id = %s
            ORDER BY i.name
            """,
            (user_id,),
        )
        return cursor.fetchall()
