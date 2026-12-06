from pydantic import BaseModel, Field


class LessonStepProgress(BaseModel):
    current_step_index: int = Field(ge=0)


class TopicProgressResponse(BaseModel):
    topic_id: str
    lesson_started: bool
    current_step_index: int
    lesson_completed: bool
    best_score_percent: float | None
    last_score_percent: float | None
    attempts_count: int
    mastery: str


class LessonCompletionResponse(BaseModel):
    topic_id: str
    lesson_completed: bool
    xp_earned: int
