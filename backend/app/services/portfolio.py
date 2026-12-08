from datetime import date
from decimal import Decimal, ROUND_HALF_UP
from uuid import UUID, uuid4

from fastapi import HTTPException, status
from psycopg import Connection
from psycopg.types.json import Jsonb

from app.schemas.portfolio import OrderRequest, SipCreateRequest
from app.services.rewards import evaluate_achievements

CENT = Decimal("0.01")
UNIT = Decimal("0.000001")


def _money(value: Decimal) -> Decimal:
    return value.quantize(CENT, rounding=ROUND_HALF_UP)


def _get_account(
    connection: Connection,
    user_id: UUID,
    *,
    for_update: bool = False,
) -> dict:
    lock_clause = " FOR UPDATE" if for_update else ""
    with connection.cursor() as cursor:
        cursor.execute(
            f"""
            SELECT id, initial_virtual_cash, cash_balance
            FROM simulation_accounts
            WHERE user_id = %s
            {lock_clause}
            """,
            (user_id,),
        )
        account = cursor.fetchone()
    if account is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No virtual portfolio is configured for this user.",
        )
    return account


def _get_price(
    connection: Connection,
    user_id: UUID,
    instrument_id: str,
) -> tuple[dict, Decimal]:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT i.id, i.asset_type, i.symbol, i.name, i.category,
                   i.base_price, i.details,
                   COALESCE(
                     (SELECT p.price
                      FROM market_prices AS p
                      WHERE p.instrument_id = i.id
                      ORDER BY p.observed_at DESC
                      LIMIT 1),
                     i.base_price
                   ) * (1 + COALESCE(adj.change_percent, 0) / 100)
                     AS current_price
            FROM market_instruments AS i
            JOIN users AS u ON u.id = %s
            LEFT JOIN market_scenario_adjustments AS adj
              ON adj.scenario_id = u.selected_market_scenario
             AND adj.instrument_id = i.id
            WHERE i.id = %s AND i.is_active
            """,
            (user_id, instrument_id),
        )
        instrument = cursor.fetchone()
    if instrument is None:
        raise HTTPException(status_code=404, detail="Market instrument not found.")
    return instrument, instrument["current_price"]


def _apply_buy(
    connection: Connection,
    account_id: UUID,
    instrument_id: str,
    quantity: Decimal,
    unit_price: Decimal,
    amount: Decimal,
) -> None:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            UPDATE simulation_accounts
            SET cash_balance = cash_balance - %s
            WHERE id = %s AND cash_balance >= %s
            """,
            (amount, account_id, amount),
        )
        if cursor.rowcount != 1:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Insufficient virtual cash.",
            )
        cursor.execute(
            """
            INSERT INTO simulation_holdings (
              account_id, instrument_id, quantity, average_buy_price
            )
            VALUES (%s, %s, %s, %s)
            ON CONFLICT (account_id, instrument_id) DO UPDATE
            SET average_buy_price =
                  ((simulation_holdings.quantity * simulation_holdings.average_buy_price)
                    + (EXCLUDED.quantity * EXCLUDED.average_buy_price))
                  / (simulation_holdings.quantity + EXCLUDED.quantity),
                quantity = simulation_holdings.quantity + EXCLUDED.quantity,
                updated_at = now()
            """,
            (account_id, instrument_id, quantity, unit_price),
        )


def _apply_sell(
    connection: Connection,
    account_id: UUID,
    instrument_id: str,
    quantity: Decimal,
    amount: Decimal,
) -> Decimal:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT quantity, average_buy_price
            FROM simulation_holdings
            WHERE account_id = %s AND instrument_id = %s
            FOR UPDATE
            """,
            (account_id, instrument_id),
        )
        holding = cursor.fetchone()
        if holding is None or holding["quantity"] < quantity:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Insufficient units in the virtual portfolio.",
            )

        realized_pnl = _money(
            amount - holding["average_buy_price"] * quantity
        )
        remaining = holding["quantity"] - quantity
        if remaining == 0:
            cursor.execute(
                """
                DELETE FROM simulation_holdings
                WHERE account_id = %s AND instrument_id = %s
                """,
                (account_id, instrument_id),
            )
        else:
            cursor.execute(
                """
                UPDATE simulation_holdings
                SET quantity = %s, updated_at = now()
                WHERE account_id = %s AND instrument_id = %s
                """,
                (remaining, account_id, instrument_id),
            )
        cursor.execute(
            """
            UPDATE simulation_accounts
            SET cash_balance = cash_balance + %s
            WHERE id = %s
            """,
            (amount, account_id),
        )
        return realized_pnl


def _insert_transaction(
    connection: Connection,
    *,
    account_id: UUID,
    idempotency_key: str,
    transaction_type: str,
    instrument_id: str,
    quantity: Decimal,
    unit_price: Decimal,
    amount: Decimal,
    realized_pnl: Decimal | None = None,
    takeaway: dict | None = None,
) -> dict:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            INSERT INTO simulation_transactions (
              account_id, idempotency_key, transaction_type, instrument_id,
              quantity, unit_price, total_amount, realized_pnl, learning_takeaway
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
            RETURNING id, transaction_type, instrument_id, quantity, unit_price,
                      total_amount, realized_pnl, occurred_at
            """,
            (
                account_id,
                idempotency_key,
                transaction_type,
                instrument_id,
                quantity,
                unit_price,
                amount,
                realized_pnl,
                Jsonb(takeaway or {}),
            ),
        )
        return cursor.fetchone()


def _existing_idempotent_transaction(
    connection: Connection,
    account_id: UUID,
    idempotency_key: str,
) -> dict | None:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT id, account_id, transaction_type, instrument_id, quantity,
                   unit_price, total_amount, realized_pnl, occurred_at
            FROM simulation_transactions
            WHERE idempotency_key = %s
            """,
            (idempotency_key,),
        )
        transaction = cursor.fetchone()
    if transaction and transaction["account_id"] != account_id:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This idempotency key has already been used.",
        )
    if transaction:
        transaction.pop("account_id")
    return transaction


def _lock_idempotency_key(connection: Connection, key: str) -> None:
    # Serialize retries that use the same key before checking for an earlier result.
    with connection.cursor() as cursor:
        cursor.execute(
            "SELECT pg_advisory_xact_lock(hashtextextended(%s, 0))",
            (key,),
        )


def get_portfolio(connection: Connection, user_id: UUID) -> dict:
    account = _get_account(connection, user_id)
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT h.instrument_id, i.asset_type, i.symbol, i.name, i.category,
                   h.quantity, h.average_buy_price,
                   COALESCE(
                     (SELECT p.price
                      FROM market_prices AS p
                      WHERE p.instrument_id = i.id
                      ORDER BY p.observed_at DESC
                      LIMIT 1),
                     i.base_price
                   ) * (1 + COALESCE(adj.change_percent, 0) / 100)
                     AS current_price
            FROM simulation_holdings AS h
            JOIN market_instruments AS i ON i.id = h.instrument_id
            JOIN users AS u ON u.id = %s
            LEFT JOIN market_scenario_adjustments AS adj
              ON adj.scenario_id = u.selected_market_scenario
             AND adj.instrument_id = i.id
            WHERE h.account_id = %s
            ORDER BY i.name
            """,
            (user_id, account["id"]),
        )
        holdings = cursor.fetchall()
        cursor.execute(
            """
            SELECT id, fund_id, monthly_amount, duration_years,
                   expected_annual_return, status, created_at
            FROM virtual_sip_plans
            WHERE account_id = %s
            ORDER BY created_at DESC
            """,
            (account["id"],),
        )
        sip_plans = cursor.fetchall()
        cursor.execute(
            """
            SELECT id, transaction_type, instrument_id, quantity, unit_price,
                   total_amount, realized_pnl, occurred_at
            FROM simulation_transactions
            WHERE account_id = %s
            ORDER BY occurred_at DESC
            LIMIT 50
            """,
            (account["id"],),
        )
        transactions = cursor.fetchall()

    holdings_value = sum(
        (row["quantity"] * row["current_price"] for row in holdings),
        start=Decimal("0"),
    )
    total_invested = sum(
        (row["quantity"] * row["average_buy_price"] for row in holdings),
        start=Decimal("0"),
    )
    return {
        "initial_virtual_cash": account["initial_virtual_cash"],
        "cash_balance": account["cash_balance"],
        "holdings_value": _money(holdings_value),
        "total_invested": _money(total_invested),
        "total_portfolio_value": _money(
            account["cash_balance"] + holdings_value
        ),
        "holdings": holdings,
        "sip_plans": sip_plans,
        "recent_transactions": transactions,
    }


def execute_order(
    connection: Connection,
    user_id: UUID,
    request: OrderRequest,
    idempotency_key: str,
) -> dict:
    with connection.transaction():
        _lock_idempotency_key(connection, idempotency_key)
        account = _get_account(connection, user_id, for_update=True)
        duplicate = _existing_idempotent_transaction(
            connection, account["id"], idempotency_key
        )
        if duplicate:
            return duplicate

        instrument, current_price = _get_price(
            connection,
            user_id,
            request.instrument_id,
        )
        if instrument["asset_type"] not in ("stock", "fund"):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Only stock and mutual-fund instruments can be ordered.",
            )
        if (
            instrument["asset_type"] == "stock"
            and request.quantity != request.quantity.to_integral_value()
        ):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Stock shares must be whole numbers.",
            )

        amount = _money(request.quantity * current_price)
        if amount <= 0:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Order amount must be at least one paisa.",
            )
        transaction_type = (
            ("TRADE_" if request.mode == "trade" else "") + request.side
        )
        realized_pnl = None
        if request.side == "BUY":
            _apply_buy(
                connection,
                account["id"],
                instrument["id"],
                request.quantity,
                current_price,
                amount,
            )
        else:
            realized_pnl = _apply_sell(
                connection,
                account["id"],
                instrument["id"],
                request.quantity,
                amount,
            )
        transaction = _insert_transaction(
            connection,
            account_id=account["id"],
            idempotency_key=idempotency_key,
            transaction_type=transaction_type,
            instrument_id=instrument["id"],
            quantity=request.quantity,
            unit_price=current_price,
            amount=amount,
            realized_pnl=realized_pnl,
            takeaway={
                "decision": f"{request.mode.title()} {request.side.lower()} order",
                "outcome": f"{instrument['name']} virtual order recorded.",
                "explanation": "All balances and holdings are simulated.",
                "takeaway": "Market data and returns are illustrative only.",
            },
        )
        evaluate_achievements(connection, user_id)
        return transaction


def _create_fund_contribution(
    connection: Connection,
    *,
    account: dict,
    plan_id: UUID,
    fund: dict,
    amount: Decimal,
    idempotency_key: str,
    contribution_date: date,
) -> dict:
    nav = fund["current_price"]
    units = (amount / nav).quantize(UNIT, rounding=ROUND_HALF_UP)
    if units <= 0:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="The contribution amount is too small to purchase fund units.",
        )
    _apply_buy(
        connection,
        account["id"],
        fund["id"],
        units,
        nav,
        amount,
    )
    transaction = _insert_transaction(
        connection,
        account_id=account["id"],
        idempotency_key=idempotency_key,
        transaction_type="SIP_CONTRIBUTION",
        instrument_id=fund["id"],
        quantity=units,
        unit_price=nav,
        amount=amount,
        takeaway={
            "decision": "Virtual monthly SIP contribution",
            "outcome": f"Purchased {units} units at illustrative NAV {nav}.",
            "explanation": "This contribution is for educational simulation only.",
            "takeaway": "Consistent contributions can demonstrate rupee-cost averaging.",
        },
    )
    with connection.cursor() as cursor:
        cursor.execute(
            """
            INSERT INTO sip_contributions (
              sip_plan_id, transaction_id, contribution_date, units_purchased
            )
            VALUES (%s, %s, %s, %s)
            """,
            (plan_id, transaction["id"], contribution_date, units),
        )
    return transaction


def create_sip(
    connection: Connection,
    user_id: UUID,
    request: SipCreateRequest,
    idempotency_key: str,
) -> dict:
    with connection.transaction():
        _lock_idempotency_key(connection, idempotency_key)
        account = _get_account(connection, user_id, for_update=True)
        with connection.cursor() as cursor:
            cursor.execute(
                """
                SELECT p.id, p.fund_id, p.monthly_amount, p.duration_years,
                       p.expected_annual_return, p.status,
                       t.id AS transaction_id, t.transaction_type,
                       t.instrument_id, t.quantity, t.unit_price, t.total_amount,
                       t.realized_pnl, t.occurred_at
                FROM virtual_sip_plans AS p
                JOIN sip_contributions AS c ON c.sip_plan_id = p.id
                JOIN simulation_transactions AS t ON t.id = c.transaction_id
                WHERE p.account_id = %s
                  AND p.creation_idempotency_key = %s
                ORDER BY c.contribution_date
                LIMIT 1
                """,
                (account["id"], idempotency_key),
            )
            previous = cursor.fetchone()
        if previous:
            transaction = {
                "id": previous.pop("transaction_id"),
                "transaction_type": previous.pop("transaction_type"),
                "instrument_id": previous.pop("instrument_id"),
                "quantity": previous.pop("quantity"),
                "unit_price": previous.pop("unit_price"),
                "total_amount": previous.pop("total_amount"),
                "realized_pnl": previous.pop("realized_pnl"),
                "occurred_at": previous.pop("occurred_at"),
            }
            return {"plan": previous, "transaction": transaction}
        if _existing_idempotent_transaction(connection, account["id"], idempotency_key):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This idempotency key was already used for a different operation.",
            )
        fund, _ = _get_price(connection, user_id, request.fund_id)
        if fund["asset_type"] != "fund":
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="A SIP can only be created for a mutual fund.",
            )
        minimum = Decimal(str(fund["details"].get("minSipAmount", 0)))
        if request.monthly_amount < minimum:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Minimum monthly SIP for this fund is {minimum}.",
            )

        with connection.cursor() as cursor:
            cursor.execute(
                """
                INSERT INTO virtual_sip_plans (
                  account_id, fund_id, creation_idempotency_key,
                  monthly_amount, duration_years,
                  expected_annual_return
                )
                VALUES (%s, %s, %s, %s, %s, %s)
                RETURNING id, created_at
                """,
                (
                    account["id"],
                    fund["id"],
                    idempotency_key,
                    request.monthly_amount,
                    request.duration_years,
                    request.expected_annual_return,
                ),
            )
            plan = cursor.fetchone()
        transaction = _create_fund_contribution(
            connection,
            account=account,
            plan_id=plan["id"],
            fund=fund,
            amount=request.monthly_amount,
            idempotency_key=idempotency_key,
            contribution_date=plan["created_at"].date(),
        )
        evaluate_achievements(connection, user_id)
        return {
            "plan": {
                "id": plan["id"],
                "fund_id": fund["id"],
                "monthly_amount": request.monthly_amount,
                "duration_years": request.duration_years,
                "expected_annual_return": request.expected_annual_return,
                "status": "active",
            },
            "transaction": transaction,
        }


def simulate_sip_contribution(
    connection: Connection,
    user_id: UUID,
    plan_id: UUID,
    idempotency_key: str,
) -> dict:
    with connection.transaction():
        _lock_idempotency_key(connection, idempotency_key)
        account = _get_account(connection, user_id, for_update=True)
        duplicate = _existing_idempotent_transaction(
            connection, account["id"], idempotency_key
        )
        if duplicate:
            return duplicate

        with connection.cursor() as cursor:
            cursor.execute(
                """
                SELECT p.id, p.fund_id, p.monthly_amount, p.duration_years,
                       p.status, p.created_at
                FROM virtual_sip_plans AS p
                WHERE p.id = %s AND p.account_id = %s
                FOR UPDATE OF p
                """,
                (plan_id, account["id"]),
            )
            plan = cursor.fetchone()
        if plan is None:
            raise HTTPException(status_code=404, detail="SIP plan not found.")
        if plan["status"] != "active":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Resume the SIP plan before simulating a contribution.",
            )
        with connection.cursor() as cursor:
            cursor.execute(
                """
                SELECT count(*)::integer AS installments
                FROM sip_contributions
                WHERE sip_plan_id = %s
                """,
                (plan_id,),
            )
            plan["installments"] = cursor.fetchone()["installments"]
        if plan["installments"] >= plan["duration_years"] * 12:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="The SIP plan has reached its scheduled duration.",
            )

        fund, _ = _get_price(connection, user_id, plan["fund_id"])
        first_contribution = plan["created_at"].date()
        month_index = first_contribution.month - 1 + plan["installments"]
        year = first_contribution.year + month_index // 12
        month = month_index % 12 + 1
        contribution_date = date(year, month, 1)

        transaction = _create_fund_contribution(
            connection,
            account=account,
            plan_id=plan_id,
            fund=fund,
            amount=plan["monthly_amount"],
            idempotency_key=idempotency_key,
            contribution_date=contribution_date,
        )
        if plan["installments"] + 1 >= plan["duration_years"] * 12:
            with connection.cursor() as cursor:
                cursor.execute(
                    """
                    UPDATE virtual_sip_plans
                    SET status = 'completed'
                    WHERE id = %s
                    """,
                    (plan_id,),
                )
        return transaction


def update_sip_status(
    connection: Connection,
    user_id: UUID,
    plan_id: UUID,
    status_value: str,
) -> dict:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            UPDATE virtual_sip_plans AS p
            SET status = %s
            FROM simulation_accounts AS a
            WHERE p.id = %s
              AND p.account_id = a.id
              AND a.user_id = %s
              AND p.status <> 'completed'
            RETURNING p.id, p.fund_id, p.monthly_amount, p.duration_years,
                      p.expected_annual_return, p.status
            """,
            (status_value, plan_id, user_id),
        )
        updated = cursor.fetchone()
    if updated is None:
        raise HTTPException(status_code=404, detail="Active SIP plan not found.")
    return updated


def list_instruments(
    connection: Connection,
    user_id: UUID,
    asset_type: str | None,
) -> list[dict]:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT i.id, i.asset_type, i.symbol, i.name, i.category,
                   i.risk_level, i.base_price, i.details,
                   COALESCE(
                     (SELECT p.price
                      FROM market_prices AS p
                      WHERE p.instrument_id = i.id
                      ORDER BY p.observed_at DESC
                      LIMIT 1),
                     i.base_price
                   ) * (1 + COALESCE(adj.change_percent, 0) / 100) AS current_price,
                   COALESCE(adj.change_percent, 0) AS scenario_change_percent
            FROM market_instruments AS i
            JOIN users AS u ON u.id = %s
            LEFT JOIN market_scenario_adjustments AS adj
              ON adj.scenario_id = u.selected_market_scenario
             AND adj.instrument_id = i.id
            WHERE i.is_active
              AND (%s IS NULL OR i.asset_type = %s)
            ORDER BY i.asset_type, i.name
            """,
            (user_id, asset_type, asset_type),
        )
        return cursor.fetchall()


def get_instrument_history(
    connection: Connection,
    instrument_id: str,
    days: int,
) -> list[dict]:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT observed_at, price, change_percent
            FROM market_prices
            WHERE instrument_id = %s
              AND observed_at >= now() - make_interval(days => %s)
            ORDER BY observed_at
            """,
            (instrument_id, days),
        )
        history = cursor.fetchall()
        if not history:
            cursor.execute(
                "SELECT 1 FROM market_instruments WHERE id = %s AND is_active",
                (instrument_id,),
            )
            if cursor.fetchone() is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Market instrument not found.",
                )
        return history
