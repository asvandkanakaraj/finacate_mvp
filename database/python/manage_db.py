import argparse
from pathlib import Path

from psycopg import Connection

from db import connect_database


DATABASE_DIR = Path(__file__).resolve().parents[1]
MIGRATIONS_DIR = DATABASE_DIR / "migrations"
SEEDS_DIR = DATABASE_DIR / "seeds"

HISTORY_TABLES = {
    "migrations": "database_migrations",
    "seeds": "database_seeds",
}


def ensure_history_tables(connection: Connection) -> None:
    with connection.cursor() as cursor:
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS database_migrations (
              file_name text PRIMARY KEY,
              applied_at timestamptz NOT NULL DEFAULT now()
            )
            """
        )
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS database_seeds (
              file_name text PRIMARY KEY,
              applied_at timestamptz NOT NULL DEFAULT now()
            )
            """
        )


def applied_files(connection: Connection, history_table: str) -> set[str]:
    if history_table not in HISTORY_TABLES.values():
        raise ValueError(f"Unknown history table: {history_table}")

    with connection.cursor() as cursor:
        cursor.execute(f"SELECT file_name FROM {history_table}")
        return {row[0] for row in cursor.fetchall()}


def apply_directory(
    connection: Connection,
    directory: Path,
    history_table: str,
) -> None:
    applied = applied_files(connection, history_table)
    for sql_file in sorted(directory.glob("*.sql")):
        if sql_file.name in applied:
            print(f"Already applied: {sql_file.name}")
            continue

        script = sql_file.read_text(encoding="utf-8")
        with connection.transaction():
            with connection.cursor() as cursor:
                cursor.execute(script)
                cursor.execute(
                    f"INSERT INTO {history_table} (file_name) VALUES (%s)",
                    (sql_file.name,),
                )
        print(f"Applied: {sql_file.name}")


def require_migrations(connection: Connection) -> None:
    applied = applied_files(connection, HISTORY_TABLES["migrations"])
    pending = [
        path.name
        for path in sorted(MIGRATIONS_DIR.glob("*.sql"))
        if path.name not in applied
    ]
    if pending:
        raise RuntimeError(
            "Apply database migrations before seeds. Pending: "
            + ", ".join(pending)
        )


def show_status(connection: Connection) -> None:
    for label, directory in (
        ("Migrations", MIGRATIONS_DIR),
        ("Seeds", SEEDS_DIR),
    ):
        applied = applied_files(connection, HISTORY_TABLES[label.lower()])
        print(f"{label}:")
        for sql_file in sorted(directory.glob("*.sql")):
            state = "applied" if sql_file.name in applied else "pending"
            print(f"  {state}: {sql_file.name}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Manage the Finacate database.")
    parser.add_argument(
        "command",
        choices=("setup", "migrate", "seed", "status"),
        help="Apply migrations and seeds, or show their status.",
    )
    args = parser.parse_args()

    with connect_database() as connection:
        ensure_history_tables(connection)

        if args.command in ("setup", "migrate"):
            apply_directory(
                connection,
                MIGRATIONS_DIR,
                HISTORY_TABLES["migrations"],
            )

        if args.command in ("setup", "seed"):
            require_migrations(connection)
            apply_directory(
                connection,
                SEEDS_DIR,
                HISTORY_TABLES["seeds"],
            )

        if args.command == "status":
            show_status(connection)


if __name__ == "__main__":
    main()
