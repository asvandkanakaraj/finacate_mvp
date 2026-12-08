from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field


class OrderRequest(BaseModel):
    mode: Literal["invest", "trade"]
    side: Literal["BUY", "SELL"]
    instrument_id: str
    quantity: Decimal = Field(gt=0, max_digits=19, decimal_places=6)


class SipCreateRequest(BaseModel):
    fund_id: str
    monthly_amount: Decimal = Field(gt=0, max_digits=19, decimal_places=2)
    duration_years: int = Field(ge=1, le=50)
    expected_annual_return: Decimal = Field(ge=0, le=100, max_digits=7, decimal_places=4)


class SipStatusRequest(BaseModel):
    status: Literal["active", "paused"]


class TransactionResponse(BaseModel):
    id: UUID
    transaction_type: str
    instrument_id: str
    quantity: Decimal
    unit_price: Decimal
    total_amount: Decimal
    realized_pnl: Decimal | None
    occurred_at: str


class PortfolioResponse(BaseModel):
    initial_virtual_cash: Decimal
    cash_balance: Decimal
    holdings_value: Decimal
    total_invested: Decimal
    total_portfolio_value: Decimal
    holdings: list[dict]
    sip_plans: list[dict]
    recent_transactions: list[dict]
