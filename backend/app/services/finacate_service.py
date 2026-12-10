from datetime import datetime, timezone
from typing import Any

from fastapi import HTTPException, status

from app.core.supabase import (
    SupabaseNotConfiguredError,
    SupabaseRestClient,
    SupabaseUpstreamError,
)
from app.models.curriculum_catalog import (
    CURRICULUM_TOPICS,
    DECISION_SCENARIOS,
    LEARNING_PATHS_TOPICS,
    TOPIC_MAP,
)
from app.schemas.api_schemas import (
    AssessmentSubmissionRequest,
    AssessmentSubmissionResponse,
    CohortStudentSummarySchema,
    DecisionPracticeRecordSchema,
    DecisionScenarioSubmissionRequest,
    DecisionScenarioSubmissionResponse,
    EducatorCohortDashboardResponse,
    LessonCompleteResponse,
    StudentProfileResponse,
    StudentProgressBundleResponse,
    TopicProgressSchema,
)
from app.services.learning_rules import (
    check_topic_chain_comprehension,
    compute_student_level_info,
    compute_unlocked_map,
    resolve_non_downgrading_mastery,
)


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class FinacateService:
    """
    Business logic service that persists Finacate student & cohort data in
    Supabase PostgreSQL while enforcing all prerequisite and mastery rules.
    """

    def __init__(self, db: SupabaseRestClient) -> None:
        self._db = db

    def _ensure_configured(self) -> None:
        if not self._db.is_configured:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=(
                    "Supabase is not configured yet. Add SUPABASE_URL and "
                    "SUPABASE_SERVICE_ROLE_KEY to backend/.env and run the SQL "
                    "migrations in backend/migrations/."
                ),
            )

    def _load_student_and_cohort(
        self, student_id: str
    ) -> tuple[dict[str, Any], dict[str, Any]]:
        self._ensure_configured()
        try:
            students = self._db.select("students", {"id": f"eq.{student_id}", "select": "*"})
            if not students:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Student '{student_id}' not found in Supabase.",
                )
            student_row = students[0]
            cohorts = self._db.select(
                "cohorts", {"id": f"eq.{student_row['cohort_id']}", "select": "*"}
            )
            cohort_row = cohorts[0] if cohorts else {"assigned_path_id": "path-core"}
            return student_row, cohort_row
        except SupabaseNotConfiguredError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
            ) from exc
        except SupabaseUpstreamError as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY, detail=exc.message
            ) from exc

    def _load_topic_progress_map(self, student_id: str) -> dict[str, dict[str, Any]]:
        rows = self._db.select(
            "student_topic_progress",
            {"student_id": f"eq.{student_id}", "select": "*"},
        )
        by_topic: dict[str, dict[str, Any]] = {r["topic_id"]: r for r in rows}

        # Ensure all 14 static curriculum topics have a baseline entry
        for t in CURRICULUM_TOPICS:
            if t.id not in by_topic:
                by_topic[t.id] = {
                    "student_id": student_id,
                    "topic_id": t.id,
                    "lesson_started": False,
                    "current_step_index": 0,
                    "lesson_completed": False,
                    "best_score_percent": None,
                    "last_score_percent": None,
                    "attempts_count": 0,
                    "mastery": "not_started",
                }
        return by_topic

    def _build_profile_schema(
        self, student_row: dict[str, Any], assigned_path_id: str
    ) -> StudentProfileResponse:
        xp = int(student_row.get("xp", 0))
        return StudentProfileResponse(
            id=student_row["id"],
            student_code=student_row["student_code"],
            full_name=student_row["full_name"],
            first_name=student_row["first_name"],
            email=student_row["email"],
            institution_id=student_row["institution_id"],
            cohort_id=student_row["cohort_id"],
            assigned_path_id=assigned_path_id,
            program=student_row.get("program", ""),
            semester=student_row.get("semester", ""),
            avatar_initials=student_row.get("avatar_initials", "ST"),
            xp=xp,
            streak_days=int(student_row.get("streak_days", 0)),
            joined_label=student_row.get("joined_label", ""),
            level_info=compute_student_level_info(xp),
        )

    def _sync_student_summary_fields(
        self, student_id: str, new_xp: int, progress_map: dict[str, dict[str, Any]]
    ) -> None:
        completed_count = sum(
            1 for p in progress_map.values() if p.get("lesson_completed")
        )
        scored = [
            int(p["best_score_percent"])
            for p in progress_map.values()
            if p.get("best_score_percent") is not None
        ]
        avg_score = round(sum(scored) / len(scored)) if scored else 0
        weak_topics = [
            f"{TOPIC_MAP[tid].short_title} ({p['best_score_percent']}%)"
            for tid, p in progress_map.items()
            if tid in TOPIC_MAP
            and p.get("best_score_percent") is not None
            and int(p["best_score_percent"]) < 85
        ]
        status_label = (
            "Strong Progress"
            if completed_count >= 8 and avg_score >= 85
            else "On Track"
            if avg_score >= 65
            else "Needs Attention"
        )
        self._db.update(
            "students",
            {"id": f"eq.{student_id}"},
            {
                "xp": new_xp,
                "last_active_label": "Just now",
                "status_label": status_label,
                "weak_topics": weak_topics,
            },
        )

    def get_student_profile(self, student_id: str) -> StudentProfileResponse:
        student_row, cohort_row = self._load_student_and_cohort(student_id)
        return self._build_profile_schema(
            student_row, cohort_row.get("assigned_path_id", "path-core")
        )

    def get_student_progress_bundle(
        self, student_id: str
    ) -> StudentProgressBundleResponse:
        student_row, cohort_row = self._load_student_and_cohort(student_id)
        progress_map = self._load_topic_progress_map(student_id)
        unlocked_map = compute_unlocked_map(progress_map)

        topic_schemas: dict[str, TopicProgressSchema] = {}
        for tid, row in progress_map.items():
            topic_schemas[tid] = TopicProgressSchema(
                topic_id=tid,
                lesson_started=bool(row.get("lesson_started", False)),
                current_step_index=int(row.get("current_step_index", 0)),
                lesson_completed=bool(row.get("lesson_completed", False)),
                best_score_percent=row.get("best_score_percent"),
                last_score_percent=row.get("last_score_percent"),
                attempts_count=int(row.get("attempts_count", 0)),
                mastery=row.get("mastery", "not_started"),
                unlocked=bool(unlocked_map.get(tid, False)),
            )

        decision_rows = self._db.select(
            "decision_practice_attempts",
            {
                "student_id": f"eq.{student_id}",
                "select": "*",
                "order": "submitted_at.asc",
            },
        )
        completed_scenarios: dict[str, DecisionPracticeRecordSchema] = {}
        for dr in decision_rows:
            sid = dr["scenario_id"]
            prev = completed_scenarios.get(sid)
            completed_scenarios[sid] = DecisionPracticeRecordSchema(
                scenario_id=sid,
                chosen_option_id=dr["chosen_option_id"],
                is_recommended=bool(
                    (prev and prev.is_recommended) or dr["is_recommended"]
                ),
                xp_awarded=int(dr.get("xp_awarded", 0)),
            )

        return StudentProgressBundleResponse(
            student=self._build_profile_schema(
                student_row, cohort_row.get("assigned_path_id", "path-core")
            ),
            topic_progress=topic_schemas,
            completed_scenarios=completed_scenarios,
        )

    def update_lesson_step(
        self, student_id: str, topic_id: str, step_index: int
    ) -> TopicProgressSchema:
        if topic_id not in TOPIC_MAP:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Unknown curriculum topic '{topic_id}'.",
            )
        self._load_student_and_cohort(student_id)
        progress_map = self._load_topic_progress_map(student_id)
        unlocked_map = compute_unlocked_map(progress_map)

        if not unlocked_map.get(topic_id, False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Prerequisite topics must be passed (60%+) before starting this lesson.",
            )

        existing = progress_map[topic_id]
        next_mastery = (
            "introduced"
            if existing.get("mastery") == "not_started"
            else existing.get("mastery", "introduced")
        )
        next_step = max(int(existing.get("current_step_index", 0)), step_index)

        payload = {
            "student_id": student_id,
            "topic_id": topic_id,
            "lesson_started": True,
            "current_step_index": next_step,
            "lesson_completed": bool(existing.get("lesson_completed", False)),
            "best_score_percent": existing.get("best_score_percent"),
            "last_score_percent": existing.get("last_score_percent"),
            "attempts_count": int(existing.get("attempts_count", 0)),
            "mastery": next_mastery,
            "updated_at": _now_iso(),
        }
        self._db.upsert("student_topic_progress", payload, "student_id,topic_id")

        return TopicProgressSchema(**payload, unlocked=True)

    def complete_lesson(
        self, student_id: str, topic_id: str
    ) -> LessonCompleteResponse:
        topic = TOPIC_MAP.get(topic_id)
        if not topic:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Unknown curriculum topic '{topic_id}'.",
            )
        student_row, _ = self._load_student_and_cohort(student_id)
        progress_map = self._load_topic_progress_map(student_id)
        unlocked_map = compute_unlocked_map(progress_map)

        if not unlocked_map.get(topic_id, False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cannot complete a locked topic before passing prerequisites.",
            )

        existing = progress_map[topic_id]
        already_completed = bool(existing.get("lesson_completed", False))
        xp_earned = 0 if already_completed else topic.xp_lesson
        next_mastery = (
            "learning"
            if existing.get("mastery") in ("not_started", "introduced")
            else existing.get("mastery", "learning")
        )

        payload = {
            "student_id": student_id,
            "topic_id": topic_id,
            "lesson_started": True,
            "current_step_index": topic.lesson_step_count - 1,
            "lesson_completed": True,
            "best_score_percent": existing.get("best_score_percent"),
            "last_score_percent": existing.get("last_score_percent"),
            "attempts_count": int(existing.get("attempts_count", 0)),
            "mastery": next_mastery,
            "updated_at": _now_iso(),
        }
        self._db.upsert("student_topic_progress", payload, "student_id,topic_id")
        progress_map[topic_id] = payload

        new_total_xp = int(student_row.get("xp", 0)) + xp_earned
        self._sync_student_summary_fields(student_id, new_total_xp, progress_map)

        return LessonCompleteResponse(
            topic_id=topic_id,
            lesson_completed=True,
            mastery=next_mastery,
            xp_earned=xp_earned,
            total_xp=new_total_xp,
        )

    def submit_assessment(
        self, student_id: str, req: AssessmentSubmissionRequest
    ) -> AssessmentSubmissionResponse:
        topic = TOPIC_MAP.get(req.topic_id)
        if not topic:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Unknown curriculum topic '{req.topic_id}'.",
            )
        if req.correct_count > req.total_questions:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="correct_count cannot exceed total_questions.",
            )

        student_row, _ = self._load_student_and_cohort(student_id)
        progress_map = self._load_topic_progress_map(student_id)
        prev_unlocked = compute_unlocked_map(progress_map)

        existing = progress_map[req.topic_id]
        if not prev_unlocked.get(req.topic_id, False) or not existing.get(
            "lesson_completed"
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Lesson must be unlocked and completed before submitting its assessment.",
            )

        score_percent = round((req.correct_count / req.total_questions) * 100)
        prev_mastery = existing.get("mastery", "learning")
        new_mastery = resolve_non_downgrading_mastery(prev_mastery, score_percent)

        prev_best = existing.get("best_score_percent")
        xp_earned = 0
        if score_percent >= 60 and (prev_best is None or int(prev_best) < 60):
            xp_earned += topic.xp_assessment
        if score_percent >= 85 and prev_mastery != "mastered":
            xp_earned += topic.xp_mastery_bonus

        now = _now_iso()
        updated_row = {
            "student_id": student_id,
            "topic_id": req.topic_id,
            "lesson_started": True,
            "current_step_index": topic.lesson_step_count - 1,
            "lesson_completed": True,
            "best_score_percent": max(int(prev_best or 0), score_percent),
            "last_score_percent": score_percent,
            "attempts_count": int(existing.get("attempts_count", 0)) + 1,
            "last_attempt_at": now,
            "mastery": new_mastery,
            "updated_at": now,
        }
        self._db.upsert("student_topic_progress", updated_row, "student_id,topic_id")
        self._db.insert(
            "assessment_attempts",
            {
                "student_id": student_id,
                "topic_id": req.topic_id,
                "correct_count": req.correct_count,
                "total_questions": req.total_questions,
                "score_percent": score_percent,
                "mastery_after": new_mastery,
                "xp_awarded": xp_earned,
                "submitted_at": now,
            },
        )

        progress_map[req.topic_id] = updated_row
        after_unlocked = compute_unlocked_map(progress_map)
        unlocked_titles = [
            t.title
            for t in CURRICULUM_TOPICS
            if not prev_unlocked.get(t.id) and after_unlocked.get(t.id)
        ]

        new_total_xp = int(student_row.get("xp", 0)) + xp_earned
        self._sync_student_summary_fields(student_id, new_total_xp, progress_map)

        return AssessmentSubmissionResponse(
            topic_id=req.topic_id,
            score_percent=score_percent,
            new_mastery=new_mastery,
            xp_earned=xp_earned,
            total_xp=new_total_xp,
            unlocked_topic_titles=unlocked_titles,
        )

    def submit_decision_scenario(
        self, student_id: str, req: DecisionScenarioSubmissionRequest
    ) -> DecisionScenarioSubmissionResponse:
        scenario = DECISION_SCENARIOS.get(req.scenario_id)
        if not scenario:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Unknown decision scenario '{req.scenario_id}'.",
            )
        option = next(
            (o for o in scenario.options if o.id == req.chosen_option_id), None
        )
        if not option:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Unknown option '{req.chosen_option_id}' for scenario '{req.scenario_id}'.",
            )

        student_row, _ = self._load_student_and_cohort(student_id)
        progress_map = self._load_topic_progress_map(student_id)
        unlocked_map = compute_unlocked_map(progress_map)

        if not check_topic_chain_comprehension(
            scenario.required_topic_id, progress_map, unlocked_map
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=(
                    f"Complete and pass '{scenario.required_topic_id}' (60%+) "
                    "before submitting this decision scenario."
                ),
            )

        prior_sound = self._db.select(
            "decision_practice_attempts",
            {
                "student_id": f"eq.{student_id}",
                "scenario_id": f"eq.{req.scenario_id}",
                "is_recommended": "eq.true",
                "select": "id",
                "limit": "1",
            },
        )
        xp_earned = (
            scenario.xp_reward if option.is_recommended and not prior_sound else 0
        )

        self._db.insert(
            "decision_practice_attempts",
            {
                "student_id": student_id,
                "scenario_id": req.scenario_id,
                "chosen_option_id": req.chosen_option_id,
                "is_recommended": option.is_recommended,
                "xp_awarded": xp_earned,
                "submitted_at": _now_iso(),
            },
        )

        new_total_xp = int(student_row.get("xp", 0)) + xp_earned
        if xp_earned > 0:
            self._sync_student_summary_fields(student_id, new_total_xp, progress_map)

        return DecisionScenarioSubmissionResponse(
            ok=True,
            scenario_id=req.scenario_id,
            chosen_option_id=req.chosen_option_id,
            is_recommended=option.is_recommended,
            xp_earned=xp_earned,
            total_xp=new_total_xp,
        )

    def get_cohort_dashboard(
        self, cohort_id: str = "cohort-fdc-2026"
    ) -> EducatorCohortDashboardResponse:
        self._ensure_configured()
        try:
            cohorts = self._db.select(
                "cohorts", {"id": f"eq.{cohort_id}", "select": "*"}
            )
            if not cohorts:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Cohort '{cohort_id}' not found in Supabase.",
                )
            cohort = cohorts[0]
            institutions = self._db.select(
                "institutions",
                {"id": f"eq.{cohort['institution_id']}", "select": "*"},
            )
            institution_name = (
                institutions[0]["name"] if institutions else "Finacate Demo College"
            )

            assigned_path_id = cohort.get("assigned_path_id", "path-core")
            total_lessons = len(
                LEARNING_PATHS_TOPICS.get(
                    assigned_path_id, LEARNING_PATHS_TOPICS["path-core"]
                )
            )

            students = self._db.select(
                "students",
                {
                    "cohort_id": f"eq.{cohort_id}",
                    "select": "*",
                    "order": "student_code.asc",
                },
            )
            all_progress = self._db.select(
                "student_topic_progress", {"select": "*"}
            )
            progress_by_student: dict[str, list[dict[str, Any]]] = {}
            for pr in all_progress:
                progress_by_student.setdefault(pr["student_id"], []).append(pr)

            summaries: list[CohortStudentSummarySchema] = []
            for stu in students:
                stu_prog = progress_by_student.get(stu["id"], [])
                lessons_done = sum(
                    1 for p in stu_prog if p.get("lesson_completed")
                )
                mastered = sum(
                    1 for p in stu_prog if p.get("mastery") == "mastered"
                )
                scores = [
                    int(p["best_score_percent"])
                    for p in stu_prog
                    if p.get("best_score_percent") is not None
                ]
                avg_score = round(sum(scores) / len(scores)) if scores else 0
                summaries.append(
                    CohortStudentSummarySchema(
                        id=stu["id"],
                        name=stu["full_name"],
                        student_code=stu["student_code"],
                        program=stu.get("program", ""),
                        year_label=stu.get("year_label", ""),
                        assigned_path_id=assigned_path_id,
                        lessons_completed=lessons_done,
                        total_lessons=total_lessons,
                        topics_mastered=mastered,
                        avg_assessment_score=avg_score,
                        xp=int(stu.get("xp", 0)),
                        streak_days=int(stu.get("streak_days", 0)),
                        last_active=stu.get("last_active_label", "Today"),
                        status=stu.get("status_label", "On Track"),
                        weak_topics=list(stu.get("weak_topics") or []),
                    )
                )

            return EducatorCohortDashboardResponse(
                cohort_id=cohort["id"],
                cohort_name=cohort["name"],
                academic_year=cohort["academic_year"],
                institution_id=cohort["institution_id"],
                institution_name=institution_name,
                assigned_path_id=assigned_path_id,
                students=summaries,
            )
        except SupabaseUpstreamError as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY, detail=exc.message
            ) from exc

    def assign_cohort_learning_path(
        self, cohort_id: str, learning_path_id: str
    ) -> EducatorCohortDashboardResponse:
        if learning_path_id not in LEARNING_PATHS_TOPICS:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Unknown learning path '{learning_path_id}'.",
            )
        self._ensure_configured()
        updated = self._db.update(
            "cohorts",
            {"id": f"eq.{cohort_id}"},
            {"assigned_path_id": learning_path_id},
        )
        if not updated:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Cohort '{cohort_id}' not found in Supabase.",
            )
        return self.get_cohort_dashboard(cohort_id)
