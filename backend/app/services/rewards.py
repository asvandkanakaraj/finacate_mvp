from uuid import UUID

from psycopg import Connection


def complete_daily_tasks(
    connection: Connection,
    user_id: UUID,
    *,
    action_type: str,
    score_percent: int | None = None,
    topic_id: str | None = None,
) -> int:
    if action_type == "lesson":
        task_types = ["lesson"]
    elif action_type == "assessment" and score_percent is not None:
        task_types = []
        if score_percent >= 60:
            task_types.append("quiz")
        if score_percent >= 85 and topic_id in ("t-budgeting", "t-banking"):
            task_types.append("review")
        if not task_types:
            return 0
    else:
        return 0

    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT id, xp_reward
            FROM daily_task_definitions
            WHERE is_active AND action_type = ANY(%s)
            """,
            (task_types,),
        )
        tasks = cursor.fetchall()
        cursor.execute("SELECT CURRENT_DATE AS task_date")
        task_date = cursor.fetchone()["task_date"]

        xp_earned = 0
        for task in tasks:
            cursor.execute(
                """
                INSERT INTO user_daily_tasks (user_id, task_date, task_id, completed_at)
                VALUES (%s, %s, %s, now())
                ON CONFLICT (user_id, task_date, task_id) DO UPDATE
                SET completed_at = COALESCE(
                  user_daily_tasks.completed_at,
                  EXCLUDED.completed_at
                )
                """,
                (user_id, task_date, task["id"]),
            )
            if task["xp_reward"] <= 0:
                continue
            cursor.execute(
                """
                INSERT INTO xp_events (user_id, points, reason, source_id)
                VALUES (%s, %s, 'daily_task', %s)
                ON CONFLICT (user_id, reason, source_id) DO NOTHING
                RETURNING points
                """,
                (
                    user_id,
                    task["xp_reward"],
                    f"{task_date.isoformat()}:{task['id']}",
                ),
            )
            awarded = cursor.fetchone()
            if awarded:
                xp_earned += awarded["points"]
        return xp_earned


def evaluate_achievements(connection: Connection, user_id: UUID) -> list[str]:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT
              EXISTS (
                SELECT 1 FROM topic_progress
                WHERE user_id = %s AND lesson_completed
              ) AS first_lesson,
              EXISTS (
                SELECT 1 FROM assessment_attempts
                WHERE user_id = %s AND score_percent >= 60
              ) AS first_quiz,
              (
                SELECT count(*) = 2
                FROM topic_progress
                WHERE user_id = %s
                  AND topic_id IN ('t-money', 't-cashflow')
                  AND mastery = 'mastered'
              ) AS foundations_mastered,
              EXISTS (
                SELECT 1 FROM simulation_holdings AS h
                JOIN simulation_accounts AS a ON a.id = h.account_id
                WHERE a.user_id = %s
              ) AS first_investment,
              EXISTS (
                SELECT 1 FROM virtual_sip_plans AS p
                JOIN simulation_accounts AS a ON a.id = p.account_id
                WHERE a.user_id = %s
              ) AS first_sip,
              (
                SELECT count(*) = 3
                FROM topic_progress
                WHERE user_id = %s
                  AND topic_id IN ('t-budgeting', 't-saving', 't-emergency')
                  AND lesson_completed
              ) AS personal_finance_complete,
              (
                SELECT count(*) >= 3
                  AND bool_or(i.asset_type = 'stock' OR i.category = 'Index Fund')
                  AND bool_or(i.category = 'Debt')
                FROM simulation_holdings AS h
                JOIN market_instruments AS i ON i.id = h.instrument_id
                JOIN simulation_accounts AS a ON a.id = h.account_id
                WHERE a.user_id = %s
              ) AS diversified,
              (
                SELECT count(*) >= 5
                FROM topic_progress
                WHERE user_id = %s AND mastery = 'mastered'
              ) AS five_mastered
            """,
            (user_id,) * 8,
        )
        checks = cursor.fetchone()

        achievement_checks = {
            "ach-first-lesson": checks["first_lesson"],
            "ach-first-quiz": checks["first_quiz"],
            "ach-foundations": checks["foundations_mastered"],
            "ach-first-invest": checks["first_investment"],
            "ach-first-sip": checks["first_sip"],
            "ach-personal-fin": checks["personal_finance_complete"],
            "ach-diversified": checks["diversified"],
            "ach-five-mastered": checks["five_mastered"],
        }
        newly_unlocked = []
        for achievement_id, qualified in achievement_checks.items():
            if not qualified:
                continue
            cursor.execute(
                """
                INSERT INTO user_achievements (user_id, achievement_id)
                VALUES (%s, %s)
                ON CONFLICT (user_id, achievement_id) DO NOTHING
                RETURNING achievement_id
                """,
                (user_id, achievement_id),
            )
            unlocked = cursor.fetchone()
            if unlocked:
                newly_unlocked.append(unlocked["achievement_id"])
    return newly_unlocked


def get_daily_tasks(connection: Connection, user_id: UUID) -> list[dict]:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT d.id, d.title, d.description, d.xp_reward, d.action_type,
                   (u.completed_at IS NOT NULL) AS completed,
                   u.completed_at
            FROM daily_task_definitions AS d
            LEFT JOIN user_daily_tasks AS u
              ON u.task_id = d.id
             AND u.user_id = %s
             AND u.task_date = CURRENT_DATE
            WHERE d.is_active
            ORDER BY d.id
            """,
            (user_id,),
        )
        return cursor.fetchall()


def get_achievements(connection: Connection, user_id: UUID) -> list[dict]:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT a.id, a.title, a.description, a.category,
                   (ua.unlocked_at IS NOT NULL) AS unlocked, ua.unlocked_at
            FROM achievements AS a
            LEFT JOIN user_achievements AS ua
              ON ua.achievement_id = a.id AND ua.user_id = %s
            ORDER BY a.category, a.title
            """,
            (user_id,),
        )
        return cursor.fetchall()
