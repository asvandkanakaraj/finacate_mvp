"""
Pure Finacate Financial Literacy Progression & Mastery Rules.
Maintains strict 1-to-1 parity with frontend/src/domain/learningRules.ts.
"""

from typing import Any

from app.models.curriculum_catalog import CURRICULUM_TOPICS, TOPIC_MAP
from app.schemas.api_schemas import MasteryState, StudentLevelInfo

MASTERY_RANK: dict[str, int] = {
    "not_started": 0,
    "introduced": 1,
    "learning": 2,
    "proficient": 3,
    "mastered": 4,
}


def has_passed_topic_assessment(prog: dict[str, Any] | None) -> bool:
    """
    A topic counts as a verified prerequisite ONLY when the learner has
    completed the lesson AND passed its comprehension quiz at 60%+.
    """
    if not prog or not prog.get("lesson_completed"):
        return False
    best = prog.get("best_score_percent")
    if best is not None and best >= 60:
        return True
    return prog.get("mastery") in ("proficient", "mastered")


def resolve_non_downgrading_mastery(
    previous_mastery: MasteryState,
    score_percent: int,
) -> MasteryState:
    """
    Computes updated mastery from a quiz score without ever downgrading
    previously earned Proficient (60-84%) or Mastered (85%+) status.
    """
    attempt_mastery: MasteryState = "learning"
    if score_percent >= 85:
        attempt_mastery = "mastered"
    elif score_percent >= 60:
        attempt_mastery = "proficient"

    if MASTERY_RANK[attempt_mastery] >= MASTERY_RANK.get(previous_mastery, 0):
        return attempt_mastery
    return previous_mastery


def compute_unlocked_map(
    topic_progress: dict[str, dict[str, Any]],
) -> dict[str, bool]:
    """
    Recursively evaluates the 14-topic prerequisite DAG so downstream topics
    unlock only when all ancestor prerequisites have verified comprehension.
    """
    memo: dict[str, bool] = {}
    visiting: set[str] = set()

    def evaluate(topic_id: str) -> bool:
        if topic_id in memo:
            return memo[topic_id]
        if topic_id in visiting:
            return False

        topic = TOPIC_MAP.get(topic_id)
        if not topic:
            memo[topic_id] = False
            return False

        if not topic.prerequisite_topic_ids:
            memo[topic_id] = True
            return True

        visiting.add(topic_id)
        unlocked = all(
            evaluate(prereq_id)
            and has_passed_topic_assessment(topic_progress.get(prereq_id))
            for prereq_id in topic.prerequisite_topic_ids
        )
        visiting.remove(topic_id)
        memo[topic_id] = unlocked
        return unlocked

    for t in CURRICULUM_TOPICS:
        evaluate(t.id)
    return memo


def check_topic_chain_comprehension(
    topic_id: str,
    topic_progress: dict[str, dict[str, Any]],
    unlocked_map: dict[str, bool] | None = None,
) -> bool:
    """
    Verifies both that topic_id is legitimately unlocked through all ancestors
    AND that topic_id itself has a passing 60%+ assessment.
    """
    resolved_unlocked = unlocked_map or compute_unlocked_map(topic_progress)
    if not resolved_unlocked.get(topic_id, False):
        return False
    return has_passed_topic_assessment(topic_progress.get(topic_id))


def compute_student_level_info(xp: int) -> StudentLevelInfo:
    """Maps total student XP to Finacate's 5 financial capability levels."""
    tiers = [
        (1, "Level 1 · Money Explorer", 0, 400),
        (2, "Level 2 · Cash-Flow Planner", 400, 900),
        (3, "Level 3 · Disciplined Saver", 900, 1500),
        (4, "Level 4 · Informed Investor", 1500, 2300),
        (5, "Level 5 · Financially Capable Citizen", 2300, 3500),
    ]
    current = tiers[0]
    for tier in tiers:
        if xp >= tier[2]:
            current = tier
    level, title, min_xp, max_xp = current
    span = max(max_xp - min_xp, 1)
    pct = min(100, max(0, round(((xp - min_xp) / span) * 100)))
    return StudentLevelInfo(
        level=level,
        title=title,
        next_level_xp=max_xp,
        progress_percent=pct,
    )
