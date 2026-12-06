from uuid import UUID

from psycopg import Connection


def list_notifications(
    connection: Connection,
    user_id: UUID,
    limit: int,
) -> list[dict]:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT id, title, body, created_at, read_at
            FROM notifications
            WHERE user_id = %s
            ORDER BY created_at DESC
            LIMIT %s
            """,
            (user_id, limit),
        )
        return cursor.fetchall()


def mark_notifications_read(connection: Connection, user_id: UUID) -> int:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            UPDATE notifications
            SET read_at = now()
            WHERE user_id = %s AND read_at IS NULL
            """,
            (user_id,),
        )
        return cursor.rowcount
