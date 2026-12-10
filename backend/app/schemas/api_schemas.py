from typing import Literal

from pydantic import BaseModel, Field

MasteryState = Literal[
    "not_started",
    "introduced",
    "learning",
    "proficient",
    "mastered",
]


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"
    service: str = "finacate-api"
    environment: str
    supabase_configured: bool
    supabase_connected: bool
    supabase_state: Literal[
        "unconfigured",
        "connected_needs_migration",
        "connected_ready",
        "connection_error",
    ]
    missing_tables: list[str] = Field(default_factory=list)
    detail: str


class StudentLevelInfo(BaseModel):
    level: int
    title: str
    next_level_xp: int
    progress_percent: int


class TopicProgressSchema(BaseModel):
    topic_id: str
    lesson_started: bool = False
    current_step_index: int = 0
    lesson_completed: bool = False
    best_score_percent: int | None = None
    last_score_percent: int | None = None
    attempts_count: int = 0
    mastery: MasteryState = "not_started"
    unlocked: bool = False


class DecisionPracticeRecordSchema(BaseModel):
    scenario_id: str
    chosen_option_id: str
    is_recommended: bool
    xp_awarded: int = 0


class StudentProfileResponse(BaseModel):
    id: str
    student_code: str
    full_name: str
    first_name: str
    email: str
    institution_id: str
    cohort_id: str
    assigned_path_id: str
    program: str
    semester: str
    avatar_initials: str
    xp: int
    streak_days: int
    joined_label: str
    level_info: StudentLevelInfo


class StudentProgressBundleResponse(BaseModel):
    student: StudentProfileResponse
    topic_progress: dict[str, TopicProgressSchema]
    completed_scenarios: dict[str, DecisionPracticeRecordSchema]


class LessonStepUpdateRequest(BaseModel):
    step_index: int = Field(ge=0, le=20)


class LessonCompleteResponse(BaseModel):
    topic_id: str
    lesson_completed: bool
    mastery: MasteryState
    xp_earned: int
    total_xp: int


class AssessmentSubmissionRequest(BaseModel):
    topic_id: str
    correct_count: int = Field(ge=0)
    total_questions: int = Field(gt=0)


class AssessmentSubmissionResponse(BaseModel):
    topic_id: str
    score_percent: int
    new_mastery: MasteryState
    xp_earned: int
    total_xp: int
    unlocked_topic_titles: list[str]


class DecisionScenarioSubmissionRequest(BaseModel):
    scenario_id: str
    chosen_option_id: str


class DecisionScenarioSubmissionResponse(BaseModel):
    ok: bool
    scenario_id: str
    chosen_option_id: str
    is_recommended: bool
    xp_earned: int
    total_xp: int


class CohortStudentSummarySchema(BaseModel):
    id: str
    name: str
    student_code: str
    program: str
    year_label: str
    assigned_path_id: str
    lessons_completed: int
    total_lessons: int
    topics_mastered: int
    avg_assessment_score: int
    xp: int
    streak_days: int
    last_active: str
    status: Literal["Strong Progress", "On Track", "Needs Attention"]
    weak_topics: list[str]


class EducatorCohortDashboardResponse(BaseModel):
    cohort_id: str
    cohort_name: str
    academic_year: str
    institution_id: str
    institution_name: str
    assigned_path_id: str
    students: list[CohortStudentSummarySchema]


class AssignCohortPathRequest(BaseModel):
    learning_path_id: str
