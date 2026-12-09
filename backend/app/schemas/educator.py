from pydantic import BaseModel, Field


class CohortLearningPathAssignment(BaseModel):
    learning_path_id: str = Field(min_length=1, max_length=100)
