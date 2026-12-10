from fastapi import APIRouter, Depends, Request

from app.schemas.api_schemas import (
    AssessmentSubmissionRequest,
    AssessmentSubmissionResponse,
    DecisionScenarioSubmissionRequest,
    DecisionScenarioSubmissionResponse,
    LessonCompleteResponse,
    LessonStepUpdateRequest,
    StudentProfileResponse,
    StudentProgressBundleResponse,
    TopicProgressSchema,
)
from app.services.finacate_service import FinacateService

router = APIRouter(prefix="/api/students", tags=["Students"])


def get_service(request: Request) -> FinacateService:
    return FinacateService(request.app.state.supabase)


@router.get("/{student_id}/profile", response_model=StudentProfileResponse)
def read_student_profile(
    student_id: str,
    service: FinacateService = Depends(get_service),
) -> StudentProfileResponse:
    return service.get_student_profile(student_id)


@router.get("/{student_id}/progress", response_model=StudentProgressBundleResponse)
def read_student_progress(
    student_id: str,
    service: FinacateService = Depends(get_service),
) -> StudentProgressBundleResponse:
    return service.get_student_progress_bundle(student_id)


@router.post(
    "/{student_id}/lessons/{topic_id}/step",
    response_model=TopicProgressSchema,
)
def record_lesson_step(
    student_id: str,
    topic_id: str,
    body: LessonStepUpdateRequest,
    service: FinacateService = Depends(get_service),
) -> TopicProgressSchema:
    return service.update_lesson_step(student_id, topic_id, body.step_index)


@router.post(
    "/{student_id}/lessons/{topic_id}/complete",
    response_model=LessonCompleteResponse,
)
def record_lesson_completion(
    student_id: str,
    topic_id: str,
    service: FinacateService = Depends(get_service),
) -> LessonCompleteResponse:
    return service.complete_lesson(student_id, topic_id)


@router.post(
    "/{student_id}/assessments",
    response_model=AssessmentSubmissionResponse,
)
def record_assessment_attempt(
    student_id: str,
    body: AssessmentSubmissionRequest,
    service: FinacateService = Depends(get_service),
) -> AssessmentSubmissionResponse:
    return service.submit_assessment(student_id, body)


@router.post(
    "/{student_id}/decision-practice",
    response_model=DecisionScenarioSubmissionResponse,
)
def record_decision_practice_attempt(
    student_id: str,
    body: DecisionScenarioSubmissionRequest,
    service: FinacateService = Depends(get_service),
) -> DecisionScenarioSubmissionResponse:
    return service.submit_decision_scenario(student_id, body)
