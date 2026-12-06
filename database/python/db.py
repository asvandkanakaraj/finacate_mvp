import os

import psycopg


def connect_database(*, autocommit: bool = True) -> psycopg.Connection:
    database_url = os.environ.get("DATABASE_URL")
    if not database_url:
        raise RuntimeError(
            "DATABASE_URL is not set. Set it to the PostgreSQL connection URL."
        )

    return psycopg.connect(database_url, autocommit=autocommit)
