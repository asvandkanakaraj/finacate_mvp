from uuid import UUID, uuid4

from fastapi import HTTPException, status
from psycopg import Connection
from psycopg.types.json import Jsonb

from app.schemas.assessments import AssessmentSubmission
from app.services.learning import _ensure_topic_unlocked
from app.services.rewards import complete_daily_tasks, evaluate_achievements


def get_assessment(
    connection: Connection,
    user_id: UUID,
    assessment_id: str,
) -> dict:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT id, topic_id, title
            FROM assessments
            WHERE id = %s AND is_active
            """,
            (assessment_id,),
        )
        assessment = cursor.fetchone()
        if assessment is None:
            raise HTTPException(status_code=404, detail="Assessment not found.")

        _ensure_topic_unlocked(connection, user_id, assessment["topic_id"])
        cursor.execute(
            """
            SELECT id, position, question_format, format_label, prompt,
                   context_scenario, options, concept_tag
            FROM assessment_questions
            WHERE assessment_id = %s
            ORDER BY position
            """,
            (assessment_id,),
        )
        assessment["questions"] = cursor.fetchall()
    return assessment


def submit_assessment(
    connection: Connection,
    user_id: UUID,
    assessment_id: str,
    submission: AssessmentSubmission,
) -> dict:
    attempt_id = uuid4()
    submitted_answers = {
        answer.question_id: answer.selected_option_index
        for answer in submission.answers
    }
    if len(submitted_answers) != len(submission.answers):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Each question may be answered only once.",
        )

    with connection.transaction():
        with connection.cursor() as cursor:
            cursor.execute(
                """
                SELECT a.topic_id, t.xp_assessment, t.xp_mastery_bonus
                FROM assessments AS a
                JOIN topics AS t ON t.id = a.topic_id
                WHERE a.id = %s AND a.is_active
                """,
                (assessment_id,),
            )
            assessment = cursor.fetchone()
            if assessment is None:
                raise HTTPException(status_code=404, detail="Assessment not found.")

            _ensure_topic_unlocked(connection, user_id, assessment["topic_id"])
            cursor.execute(
                """
                SELECT q.id, q.options, q.correct_option_index
                FROM assessment_questions AS q
                WHERE q.assessment_id = %s
                ORDER BY q.position
                """,
                (assessment_id,),
            )
            questions = cursor.fetchall()
            if not questions:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="This assessment has no questions yet.",
                )

            question_ids = {question["id"] for question in questions}
            if question_ids != set(submitted_answers):
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Answer every assessment question exactly once.",
                )

            for question in questions:
                selected = submitted_answers[question["id"]]
                if selected >= len(question["options"]):
                    raise HTTPException(
                        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                        detail="An answer option does not exist.",
                    )

            cursor.execute(
                """
                SELECT best_score_percent, mastery
                FROM topic_progress
                WHERE user_id = %s AND topic_id = %s
                FOR UPDATE
                """,
                (user_id, assessment["topic_id"]),
            )
            previous = cursor.fetchone()
            previous_best = (
                float(previous["best_score_percent"])
                if previous and previous["best_score_percent"] is not None
                else 0
            )
            previous_mastery = previous["mastery"] if previous else "learning"

            correct_count = sum(
                submitted_answers[question["id"]] == question["correct_option_index"]
                for question in questions
            )
            total_questions = len(questions)
            score_percent = round(correct_count * 100 / total_questions)
            cursor.execute(
                """
                SELECT COALESCE(max(position) - 1, 0) AS last_step_index
                FROM lesson_steps
                WHERE topic_id = %s
                """,
                (assessment["topic_id"],),
            )
            last_step_index = cursor.fetchone()["last_step_index"]
            if score_percent >= 85:
                mastery = "mastered"
            elif score_percent >= 60:
                mastery = "mastered" if previous_mastery == "mastered" else "proficient"
            else:
                mastery = (
                    "learning"
                    if previous_mastery in ("not_started", "introduced")
                    else previous_mastery
                )

            cursor.execute(
                """
                INSERT INTO assessment_attempts (
                  id, user_id, assessment_id, correct_count, total_questions,
                  score_percent, submitted_at
                )
                VALUES (%s, %s, %s, %s, %s, %s, now())
                """,
                (
                    attempt_id,
                    user_id,
                    assessment_id,
                    correct_count,
                    total_questions,
                    score_percent,
                ),
            )
            for question in questions:
                selected = submitted_answers[question["id"]]
                cursor.execute(
                    """
                    INSERT INTO assessment_responses (
                      attempt_id, question_id, response, is_correct
                    )
                    VALUES (%s, %s, %s, %s)
                    """,
                    (
                        attempt_id,
                        question["id"],
                        Jsonb({"selected_option_index": selected}),
                        selected == question["correct_option_index"],
                    ),
                )

            cursor.execute(
                """
                INSERT INTO topic_progress (
                  user_id, topic_id, lesson_started, current_step_index,
                  lesson_completed, best_score_percent, last_score_percent,
                  attempts_count, last_attempt_at, mastery
                )
                VALUES (%s, %s, true, %s, true, %s, %s, 1, now(), %s)
                ON CONFLICT (user_id, topic_id) DO UPDATE
                SET lesson_started = true,
                    lesson_completed = true,
                    best_score_percent = GREATEST(
                      COALESCE(topic_progress.best_score_percent, 0),
                      EXCLUDED.best_score_percent
                    ),
                    last_score_percent = EXCLUDED.last_score_percent,
                    attempts_count = topic_progress.attempts_count + 1,
                    last_attempt_at = now(),
                    mastery = EXCLUDED.mastery,
                    updated_at = now()
                """,
                (
                    user_id,
                    assessment["topic_id"],
                    last_step_index,
                    score_percent,
                    score_percent,
                    mastery,
                ),
            )

            xp_earned = 0
            if (
                score_percent >= 60
                and previous_best < 60
                and assessment["xp_assessment"] > 0
            ):
                cursor.execute(
                    """
                    INSERT INTO xp_events (user_id, points, reason, source_id)
                    VALUES (%s, %s, 'assessment_pass', %s)
                    ON CONFLICT (user_id, reason, source_id) DO NOTHING
                    RETURNING points
                    """,
                    (
                        user_id,
                        assessment["xp_assessment"],
                        assessment["topic_id"],
                    ),
                )
                awarded = cursor.fetchone()
                if awarded:
                    xp_earned += awarded["points"]
            if (
                score_percent >= 85
                and previous_mastery != "mastered"
                and assessment["xp_mastery_bonus"] > 0
            ):
                cursor.execute(
                    """
                    INSERT INTO xp_events (user_id, points, reason, source_id)
                    VALUES (%s, %s, 'topic_mastery', %s)
                    ON CONFLICT (user_id, reason, source_id) DO NOTHING
                    RETURNING points
                    """,
                    (
                        user_id,
                        assessment["xp_mastery_bonus"],
                        assessment["topic_id"],
                    ),
                )
                awarded = cursor.fetchone()
                if awarded:
                    xp_earned += awarded["points"]
            xp_earned += complete_daily_tasks(
                connection,
                user_id,
                action_type="assessment",
                score_percent=score_percent,
                topic_id=assessment["topic_id"],
            )
            evaluate_achievements(connection, user_id)

    return {
        "attempt_id": str(attempt_id),
        "assessment_id": assessment_id,
        "score_percent": score_percent,
        "correct_count": correct_count,
        "total_questions": total_questions,
        "mastery": mastery,
        "xp_earned": xp_earned,
    }
