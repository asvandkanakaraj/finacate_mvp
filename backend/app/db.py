from collections.abc import Generator

from fastapi import Request
from psycopg import Connection


def get_connection(request: Request) -> Generator[Connection, None, None]:
    pool = request.app.state.db_pool
    with pool.connection() as connection:
        yield connection
