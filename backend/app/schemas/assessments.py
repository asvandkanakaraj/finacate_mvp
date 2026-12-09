from pydantic import BaseModel, Field


class AssessmentAnswer(BaseModel):
    question_id: str
    selected_option_index: int = Field(ge=0)


class AssessmentSubmission(BaseModel):
    answers: list[AssessmentAnswer] = Field(min_length=1)


class AssessmentResult(BaseModel):
    attempt_id: str
    assessment_id: str
    score_percent: int
    correct_count: int
    total_questions: int
    mastery: str
    xp_earned: int
