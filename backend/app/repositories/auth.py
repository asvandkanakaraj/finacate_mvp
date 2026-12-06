from uuid import UUID

from psycopg import Connection


def find_user_by_email(connection: Connection, email: str) -> dict | None:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT id, email, password_hash, display_name, selected_market_scenario
            FROM users
            WHERE lower(email) = lower(%s)
              AND deactivated_at IS NULL
            """,
            (email,),
        )
        return cursor.fetchone()


def find_active_user(connection: Connection, user_id: UUID) -> dict | None:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT id, email, display_name, selected_market_scenario
            FROM users
            WHERE id = %s AND deactivated_at IS NULL
            """,
            (user_id,),
        )
        return cursor.fetchone()


def list_memberships(connection: Connection, user_id: UUID) -> list[dict]:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT
              im.institution_id,
              i.name AS institution_name,
              im.role,
              im.member_code,
              im.program,
              im.semester,
              im.academic_year
            FROM institution_memberships AS im
            JOIN institutions AS i ON i.id = im.institution_id
            WHERE im.user_id = %s
            ORDER BY i.name
            """,
            (user_id,),
        )
        return cursor.fetchall()
