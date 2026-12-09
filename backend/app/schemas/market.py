from pydantic import BaseModel, Field


class MarketScenarioSelection(BaseModel):
    scenario_id: str = Field(min_length=1, max_length=100)
