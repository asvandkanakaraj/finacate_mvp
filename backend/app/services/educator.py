from uuid import UUID

from fastapi import HTTPException, status
from psycopg import Connection


def list_cohort_students(
    connection: Connection,
    institution_id: str,
    cohort_id: str,
) -> dict:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT id, name, academic_year
            FROM cohorts
            WHERE id = %s AND institution_id = %s
            """,
            (cohort_id, institution_id),
        )
        cohort = cursor.fetchone()
        if cohort is None:
            raise HTTPException(status_code=404, detail="Cohort not found.")

        cursor.execute(
            """
            WITH progress_summary AS (
              SELECT user_id,
                     count(*) FILTER (WHERE lesson_completed)::integer
                       AS lessons_completed,
                     count(*) FILTER (WHERE mastery = 'mastered')::integer
                       AS topics_mastered,
                     COALESCE(round(avg(best_score_percent)), 0)::integer
                       AS average_assessment_score,
                     max(last_attempt_at) AS last_active
              FROM topic_progress
              GROUP BY user_id
            ),
            xp_summary AS (
              SELECT user_id, sum(points)::integer AS xp
              FROM xp_events
              GROUP BY user_id
            )
            SELECT u.id AS user_id, u.display_name, im.member_code, im.program,
                   im.academic_year, upe.learning_path_id,
                   COALESCE(ps.lessons_completed, 0) AS lessons_completed,
                   COALESCE(ps.topics_mastered, 0) AS topics_mastered,
                   COALESCE(ps.average_assessment_score, 0)
                     AS average_assessment_score,
                   COALESCE(xs.xp, 0) AS xp,
                   ps.last_active
            FROM cohort_memberships AS cm
            JOIN users AS u ON u.id = cm.user_id
            JOIN institution_memberships AS im
              ON im.user_id = u.id AND im.institution_id = %s
            LEFT JOIN LATERAL (
              SELECT learning_path_id
              FROM user_path_enrollments
              WHERE user_id = u.id AND status = 'active'
              ORDER BY assigned_at DESC
              LIMIT 1
            ) AS upe ON true
            LEFT JOIN progress_summary AS ps ON ps.user_id = u.id
            LEFT JOIN xp_summary AS xs ON xs.user_id = u.id
            WHERE cm.cohort_id = %s AND cm.status = 'active'
            ORDER BY u.display_name
            """,
            (institution_id, cohort_id),
        )
        students = cursor.fetchall()

    for student in students:
        score = student["average_assessment_score"]
        if student["lessons_completed"] >= 8 and score >= 85:
            student["status"] = "Strong Progress"
        elif score >= 65:
            student["status"] = "On Track"
        else:
            student["status"] = "Needs Attention"
    return {"cohort": cohort, "students": students}


def assign_path_to_cohort(
    connection: Connection,
    institution_id: str,
    cohort_id: str,
    path_id: str,
    assigned_by: UUID,
) -> dict:
    with connection.transaction():
        with connection.cursor() as cursor:
            cursor.execute(
                """
                SELECT name
                FROM cohorts
                WHERE id = %s AND institution_id = %s
                """,
                (cohort_id, institution_id),
            )
            cohort = cursor.fetchone()
            if cohort is None:
                raise HTTPException(status_code=404, detail="Cohort not found.")

            cursor.execute(
                """
                SELECT title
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
                INSERT INTO cohort_path_assignments (
                  cohort_id, learning_path_id, assigned_by
                )
                VALUES (%s, %s, %s)
                ON CONFLICT (cohort_id, learning_path_id) DO UPDATE
                SET assigned_by = EXCLUDED.assigned_by,
                    assigned_at = now()
                """,
                (cohort_id, path_id, assigned_by),
            )
            cursor.execute(
                """
                INSERT INTO user_path_enrollments (
                  user_id, learning_path_id, assigned_by
                )
                SELECT cm.user_id, %s, %s
                FROM cohort_memberships AS cm
                WHERE cm.cohort_id = %s AND cm.status = 'active'
                ON CONFLICT (user_id, learning_path_id) DO UPDATE
                SET assigned_by = EXCLUDED.assigned_by,
                    assigned_at = now(),
                    status = 'active',
                    completed_at = NULL
                """,
                (path_id, assigned_by, cohort_id),
            )
            cursor.execute(
                """
                INSERT INTO notifications (user_id, title, body)
                SELECT cm.user_id, %s, %s
                FROM cohort_memberships AS cm
                WHERE cm.cohort_id = %s AND cm.status = 'active'
                """,
                (
                    "Learning path updated",
                    f'The educator assigned "{path["title"]}" to {cohort["name"]}.',
                    cohort_id,
                ),
            )
    return {
        "cohort_id": cohort_id,
        "learning_path_id": path_id,
        "learning_path_title": path["title"],
        "assigned": True,
    }
