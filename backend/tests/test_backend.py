from typing import Any

from fastapi.testclient import TestClient

from app.core.config import Settings
from app.core.supabase import REQUIRED_MVP_TABLES, SupabaseRestClient
from app.main import create_app
from app.services.learning_rules import (
    check_topic_chain_comprehension,
    compute_unlocked_map,
    has_passed_topic_assessment,
    resolve_non_downgrading_mastery,
)


class FakeSupabaseClient(SupabaseRestClient):
    """In-memory PostgREST fake for testing FastAPI routes and persistence logic."""

    def __init__(self) -> None:
        self._configured = True
        self.tables: dict[str, list[dict[str, Any]]] = {
            "institutions": [
                {"id": "inst-fdc-01", "name": "Finacate Demo College"}
            ],
            "learning_paths": [{"id": "path-core"}, {"id": "path-market-ready"}],
            "cohorts": [
                {
                    "id": "cohort-fdc-2026",
                    "institution_id": "inst-fdc-01",
                    "name": "Cohort 2026",
                    "academic_year": "2026–27",
                    "assigned_path_id": "path-core",
                }
            ],
            "educators": [],
            "students": [
                {
                    "id": "stu-alex",
                    "institution_id": "inst-fdc-01",
                    "cohort_id": "cohort-fdc-2026",
                    "student_code": "FDC-2026-104",
                    "full_name": "Alex Mathew",
                    "first_name": "Alex",
                    "email": "alex.mathew@demo.finacate.edu",
                    "program": "B.Com (Hons.)",
                    "semester": "Semester 4",
                    "year_label": "Year 2",
                    "avatar_initials": "AM",
                    "xp": 685,
                    "streak_days": 6,
                    "joined_label": "Oct 2026",
                    "last_active_label": "Today",
                    "status_label": "On Track",
                    "weak_topics": [],
                }
            ],
            "student_topic_progress": [
                {
                    "student_id": "stu-alex",
                    "topic_id": "t-money",
                    "lesson_started": True,
                    "current_step_index": 6,
                    "lesson_completed": True,
                    "best_score_percent": 100,
                    "last_score_percent": 100,
                    "attempts_count": 1,
                    "mastery": "mastered",
                },
                {
                    "student_id": "stu-alex",
                    "topic_id": "t-cashflow",
                    "lesson_started": True,
                    "current_step_index": 6,
                    "lesson_completed": True,
                    "best_score_percent": 100,
                    "last_score_percent": 100,
                    "attempts_count": 1,
                    "mastery": "mastered",
                },
                {
                    "student_id": "stu-alex",
                    "topic_id": "t-budgeting",
                    "lesson_started": True,
                    "current_step_index": 6,
                    "lesson_completed": True,
                    "best_score_percent": 75,
                    "last_score_percent": 75,
                    "attempts_count": 1,
                    "mastery": "proficient",
                },
            ],
            "assessment_attempts": [],
            "decision_practice_attempts": [],
        }

    @property
    def is_configured(self) -> bool:
        return self._configured

    def check_connection_status(self) -> dict[str, Any]:
        return {
            "supabase_configured": True,
            "supabase_connected": True,
            "supabase_state": "connected_ready",
            "missing_tables": [],
            "detail": f"Verified {len(REQUIRED_MVP_TABLES)} tables.",
        }

    def _matches(self, row: dict[str, Any], params: dict[str, str] | None) -> bool:
        if not params:
            return True
        for k, v in params.items():
            if k in ("select", "order", "limit", "on_conflict"):
                continue
            if v.startswith("eq."):
                raw = v[3:]
                expected: Any = (
                    True if raw == "true" else False if raw == "false" else raw
                )
                if row.get(k) != expected:
                    return False
        return True

    def select(self, table: str, params: dict[str, str] | None = None) -> list[dict[str, Any]]:
        return [dict(r) for r in self.tables[table] if self._matches(r, params)]

    def insert(self, table: str, payload: dict[str, Any] | list[dict[str, Any]]) -> list[dict[str, Any]]:
        items = payload if isinstance(payload, list) else [payload]
        for item in items:
            self.tables[table].append(dict(item))
        return items

    def upsert(
        self,
        table: str,
        payload: dict[str, Any] | list[dict[str, Any]],
        on_conflict: str,
    ) -> list[dict[str, Any]]:
        keys = [k.strip() for k in on_conflict.split(",")]
        items = payload if isinstance(payload, list) else [payload]
        for item in items:
            existing = next(
                (
                    r
                    for r in self.tables[table]
                    if all(r.get(k) == item.get(k) for k in keys)
                ),
                None,
            )
            if existing is not None:
                existing.update(item)
            else:
                self.tables[table].append(dict(item))
        return items

    def update(
        self,
        table: str,
        filters: dict[str, str],
        payload: dict[str, Any],
    ) -> list[dict[str, Any]]:
        updated: list[dict[str, Any]] = []
        for r in self.tables[table]:
            if self._matches(r, filters):
                r.update(payload)
                updated.append(dict(r))
        return updated


def test_health_endpoint_in_unconfigured_demo_mode() -> None:
    unconfigured_settings = Settings(
        app_env="development",
        supabase_url="",
        supabase_service_role_key="",
    )
    client = TestClient(create_app(settings=unconfigured_settings))

    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["supabase_configured"] is False
    assert body["supabase_connected"] is False
    assert body["supabase_state"] == "unconfigured"

    # Data endpoints return honest 503 when Supabase is not configured
    prof = client.get("/api/students/stu-alex/profile")
    assert prof.status_code == 503


def test_learning_rules_parity_with_frontend() -> None:
    assert resolve_non_downgrading_mastery("proficient", 25) == "proficient"
    assert resolve_non_downgrading_mastery("mastered", 75) == "mastered"
    assert resolve_non_downgrading_mastery("learning", 75) == "proficient"
    assert resolve_non_downgrading_mastery("proficient", 100) == "mastered"

    failed_prog = {
        "lesson_completed": True,
        "best_score_percent": 50,
        "mastery": "learning",
    }
    assert has_passed_topic_assessment(failed_prog) is False

    # Spoofing t-trading as mastered without ancestor prerequisites stays locked
    spoofed = {
        "t-money": {"lesson_completed": True, "best_score_percent": 100, "mastery": "mastered"},
        "t-trading": {"lesson_completed": True, "best_score_percent": 100, "mastery": "mastered"},
    }
    unlocked = compute_unlocked_map(spoofed)
    assert unlocked["t-money"] is True
    assert unlocked["t-cashflow"] is True
    assert unlocked["t-trading"] is False
    assert check_topic_chain_comprehension("t-trading", spoofed, unlocked) is False


def test_full_student_and_educator_api_flows() -> None:
    fake_db = FakeSupabaseClient()
    app = create_app(
        settings=Settings(
            app_env="test",
            supabase_url="https://example.supabase.co",
            supabase_service_role_key="service_role_test_secret_key_1234567890",
        ),
        supabase_client=fake_db,
    )
    client = TestClient(app)

    # 1. Health reports connected_ready
    h = client.get("/health")
    assert h.status_code == 200
    assert h.json()["supabase_connected"] is True

    # 2. Locked lesson completion ('t-stocks') is blocked with 403
    locked_complete = client.post("/api/students/stu-alex/lessons/t-stocks/complete")
    assert locked_complete.status_code == 403

    # 3. Complete unlocked lesson 't-saving' (unlocked via t-budgeting 75%) -> +45 XP (685 -> 730)
    comp = client.post("/api/students/stu-alex/lessons/t-saving/complete")
    assert comp.status_code == 200
    assert comp.json()["xp_earned"] == 45
    assert comp.json()["total_xp"] == 730

    # 4. Pass 't-saving' assessment 100% (4/4) -> unlocks 'Building an Emergency Fund'
    quiz = client.post(
        "/api/students/stu-alex/assessments",
        json={"topic_id": "t-saving", "correct_count": 4, "total_questions": 4},
    )
    assert quiz.status_code == 200
    q_body = quiz.json()
    assert q_body["score_percent"] == 100
    assert q_body["new_mastery"] == "mastered"
    assert "Building an Emergency Fund" in q_body["unlocked_topic_titles"]

    # 5. Worse retake on 't-budgeting' (0/4) never downgrades Proficient
    retake = client.post(
        "/api/students/stu-alex/assessments",
        json={"topic_id": "t-budgeting", "correct_count": 0, "total_questions": 4},
    )
    assert retake.status_code == 200
    assert retake.json()["new_mastery"] == "proficient"

    # 6. Guided Decision Practice: unlocked scenario awards +40 XP once; locked scenario returns 403
    sc_ok = client.post(
        "/api/students/stu-alex/decision-practice",
        json={
            "scenario_id": "sc-stipend-budget",
            "chosen_option_id": "opt-balanced-system",
        },
    )
    assert sc_ok.status_code == 200
    assert sc_ok.json()["xp_earned"] == 40

    sc_dup = client.post(
        "/api/students/stu-alex/decision-practice",
        json={
            "scenario_id": "sc-stipend-budget",
            "chosen_option_id": "opt-balanced-system",
        },
    )
    assert sc_dup.status_code == 200
    assert sc_dup.json()["xp_earned"] == 0

    sc_locked = client.post(
        "/api/students/stu-alex/decision-practice",
        json={
            "scenario_id": "sc-credit-card-due",
            "chosen_option_id": "opt-pay-full",
        },
    )
    assert sc_locked.status_code == 403

    # 7. Educator cohort dashboard & pathway update
    cohort = client.get("/api/educator/cohorts/cohort-fdc-2026")
    assert cohort.status_code == 200
    assert cohort.json()["assigned_path_id"] == "path-core"

    assign = client.patch(
        "/api/educator/cohorts/cohort-fdc-2026/learning-path",
        json={"learning_path_id": "path-market-ready"},
    )
    assert assign.status_code == 200
    assert assign.json()["assigned_path_id"] == "path-market-ready"
