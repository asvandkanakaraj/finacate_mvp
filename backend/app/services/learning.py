from uuid import UUID

from fastapi import HTTPException, status
from psycopg import Connection

from app.services.rewards import complete_daily_tasks, evaluate_achievements


def list_paths(connection: Connection) -> list[dict]:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT id, title, subtitle, description, target_audience, estimated_weeks
            FROM learning_paths
            WHERE is_active
            ORDER BY title
            """
        )
        return cursor.fetchall()


def get_path(connection: Connection, path_id: str) -> dict:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT id, title, subtitle, description, target_audience, estimated_weeks
            FROM learning_paths
            WHERE id = %s AND is_active
            """,
            (path_id,),
        )
        path = cursor.fetchone()
        if path is None:
            raise HTTPException(status_code=404, detail="Learning path not found.")

        cursor.execute(
            """
            SELECT a.id, a.academy_number, a.title, a.subtitle, a.description,
                   a.level_label, lpa.position
            FROM learning_path_academies AS lpa
            JOIN academies AS a ON a.id = lpa.academy_id
            WHERE lpa.learning_path_id = %s
            ORDER BY lpa.position
            """,
            (path_id,),
        )
        academies = cursor.fetchall()

        cursor.execute(
            """
            SELECT t.id, t.academy_id, t.level, t.position, t.title, t.short_title,
                   t.summary, t.why_it_matters, t.estimated_minutes,
                   t.xp_lesson, t.xp_assessment, t.xp_mastery_bonus,
                   lpt.position AS path_position, lpt.is_required
            FROM learning_path_topics AS lpt
            JOIN topics AS t ON t.id = lpt.topic_id
            WHERE lpt.learning_path_id = %s
            ORDER BY lpt.position
            """,
            (path_id,),
        )
        topics = cursor.fetchall()

    return {"path": path, "academies": academies, "topics": topics}


def get_topic(connection: Connection, user_id: UUID, topic_id: str) -> dict:
    _ensure_topic_unlocked(connection, user_id, topic_id)
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT id, academy_id, level, position, title, short_title, summary,
                   why_it_matters, estimated_minutes, xp_lesson, xp_assessment,
                   xp_mastery_bonus
            FROM topics
            WHERE id = %s
            """,
            (topic_id,),
        )
        topic = cursor.fetchone()
        if topic is None:
            raise HTTPException(status_code=404, detail="Topic not found.")

        cursor.execute(
            """
            SELECT step_id, position, step_type, label, heading, content
            FROM lesson_steps
            WHERE topic_id = %s
            ORDER BY position
            """,
            (topic_id,),
        )
        topic["lesson_steps"] = cursor.fetchall()
        cursor.execute(
            """
            SELECT prerequisite_topic_id, explanation
            FROM topic_prerequisites
            WHERE topic_id = %s
            ORDER BY prerequisite_topic_id
            """,
            (topic_id,),
        )
        topic["prerequisites"] = cursor.fetchall()
    return topic


def _ensure_topic_unlocked(
    connection: Connection,
    user_id: UUID,
    topic_id: str,
) -> None:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT prerequisite_topic_id
            FROM topic_prerequisites
            WHERE topic_id = %s
              AND NOT EXISTS (
                SELECT 1
                FROM topic_progress AS progress
                WHERE progress.user_id = %s
                  AND progress.topic_id = topic_prerequisites.prerequisite_topic_id
                  AND (
                    progress.lesson_completed
                    OR progress.mastery IN ('proficient', 'mastered')
                  )
              )
            LIMIT 1
            """,
            (topic_id, user_id),
        )
        locked_prerequisite = cursor.fetchone()
    if locked_prerequisite is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Complete the topic prerequisites before starting this lesson.",
        )


def update_lesson_progress(
    connection: Connection,
    user_id: UUID,
    topic_id: str,
    current_step_index: int,
) -> dict:
    with connection.transaction():
        _ensure_topic_unlocked(connection, user_id, topic_id)
        with connection.cursor() as cursor:
            cursor.execute(
                """
                SELECT count(*) AS step_count
                FROM lesson_steps
                WHERE topic_id = %s
                """,
                (topic_id,),
            )
            step_count = cursor.fetchone()["step_count"]
            if step_count == 0:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Lesson content is not available for this topic.",
                )
            if current_step_index >= step_count:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="The requested lesson step does not exist.",
                )
            cursor.execute(
                """
                INSERT INTO topic_progress (
                  user_id, topic_id, lesson_started, current_step_index, mastery
                )
                VALUES (%s, %s, true, %s, 'introduced')
                ON CONFLICT (user_id, topic_id) DO UPDATE
                SET lesson_started = true,
                    current_step_index = GREATEST(
                      topic_progress.current_step_index,
                      EXCLUDED.current_step_index
                    ),
                    mastery = CASE
                      WHEN topic_progress.mastery = 'not_started' THEN 'introduced'
                      ELSE topic_progress.mastery
                    END,
                    updated_at = now()
                RETURNING topic_id, lesson_started, current_step_index,
                          lesson_completed, best_score_percent, last_score_percent,
                          attempts_count, mastery
                """,
                (user_id, topic_id, current_step_index),
            )
            return cursor.fetchone()


def complete_lesson(connection: Connection, user_id: UUID, topic_id: str) -> dict:
    with connection.transaction():
        _ensure_topic_unlocked(connection, user_id, topic_id)
        with connection.cursor() as cursor:
            cursor.execute(
                """
                SELECT count(*) AS step_count, max(position) - 1 AS last_step_index,
                       max(t.xp_lesson) AS xp_lesson
                FROM lesson_steps AS ls
                JOIN topics AS t ON t.id = ls.topic_id
                WHERE ls.topic_id = %s
                """,
                (topic_id,),
            )
            topic = cursor.fetchone()
            if topic["step_count"] == 0:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Lesson content is not available for this topic.",
                )

            cursor.execute(
                """
                SELECT current_step_index, lesson_completed, mastery
                FROM topic_progress
                WHERE user_id = %s AND topic_id = %s
                FOR UPDATE
                """,
                (user_id, topic_id),
            )
            progress = cursor.fetchone()
            if (
                progress is None
                or progress["current_step_index"] < topic["last_step_index"]
            ):
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Finish all lesson steps before completing the lesson.",
                )

            cursor.execute(
                """
                INSERT INTO topic_progress (
                  user_id, topic_id, lesson_started, current_step_index,
                  lesson_completed, mastery
                )
                VALUES (%s, %s, true, %s, true, 'learning')
                ON CONFLICT (user_id, topic_id) DO UPDATE
                SET lesson_started = true,
                    current_step_index = EXCLUDED.current_step_index,
                    lesson_completed = true,
                    mastery = CASE
                      WHEN topic_progress.mastery IN ('not_started', 'introduced')
                        THEN 'learning'
                      ELSE topic_progress.mastery
                    END,
                    updated_at = now()
                """,
                (user_id, topic_id, topic["last_step_index"]),
            )
            xp_earned = 0
            if not progress["lesson_completed"] and topic["xp_lesson"] > 0:
                cursor.execute(
                    """
                    INSERT INTO xp_events (user_id, points, reason, source_id)
                    VALUES (%s, %s, 'lesson_completion', %s)
                    ON CONFLICT (user_id, reason, source_id) DO NOTHING
                    RETURNING points
                    """,
                    (user_id, topic["xp_lesson"], topic_id),
                )
                awarded = cursor.fetchone()
                if awarded:
                    xp_earned = awarded["points"]
            xp_earned += complete_daily_tasks(
                connection,
                user_id,
                action_type="lesson",
            )
            evaluate_achievements(connection, user_id)

    return {
        "topic_id": topic_id,
        "lesson_completed": True,
        "xp_earned": xp_earned,
    }


def get_user_progress(connection: Connection, user_id: UUID) -> list[dict]:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT topic_id, lesson_started, current_step_index, lesson_completed,
                   best_score_percent, last_score_percent, attempts_count, mastery
            FROM topic_progress
            WHERE user_id = %s
            ORDER BY topic_id
            """,
            (user_id,),
        )
        return cursor.fetchall()
