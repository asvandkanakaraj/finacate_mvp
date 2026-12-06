import argparse
import getpass
from decimal import Decimal

import psycopg
from pydantic import EmailStr, TypeAdapter
from pwdlib import PasswordHash

from app.core.config import get_settings

password_hasher = PasswordHash.recommended()


def create_user(args: argparse.Namespace) -> None:
    database_url = get_settings().database_url.get_secret_value()
    if not database_url:
        raise RuntimeError("DATABASE_URL must be set.")

    password = getpass.getpass("Initial password (at least 12 characters): ")
    confirmation = getpass.getpass("Confirm password: ")
    if len(password) < 12:
        raise ValueError("Password must contain at least 12 characters.")
    if password != confirmation:
        raise ValueError("Passwords do not match.")
    if args.role == "student" and args.virtual_grant <= 0:
        raise ValueError("A student's virtual grant must be greater than zero.")

    email = str(TypeAdapter(EmailStr).validate_python(args.email)).lower()
    encoded_password = password_hasher.hash(password)
    with psycopg.connect(database_url) as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                """
                INSERT INTO users (email, password_hash, display_name)
                VALUES (%s, %s, %s)
                RETURNING id
                """,
                (email, encoded_password, args.display_name),
            )
            user_id = cursor.fetchone()[0]
            cursor.execute(
                """
                INSERT INTO institution_memberships (
                  institution_id, user_id, role, member_code
                )
                VALUES (%s, %s, %s, %s)
                """,
                (args.institution_id, user_id, args.role, args.member_code),
            )
            if args.cohort_id:
                cursor.execute(
                    """
                    INSERT INTO cohort_memberships (cohort_id, user_id)
                    SELECT id, %s
                    FROM cohorts
                    WHERE id = %s AND institution_id = %s
                    """,
                    (user_id, args.cohort_id, args.institution_id),
                )
                if cursor.rowcount != 1:
                    raise ValueError(
                        "The cohort does not exist in the selected institution."
                    )
            if args.role == "student":
                cursor.execute(
                    """
                    INSERT INTO simulation_accounts (
                      user_id, initial_virtual_cash, cash_balance
                    )
                    VALUES (%s, %s, %s)
                    """,
                    (user_id, args.virtual_grant, args.virtual_grant),
                )

    print(f"Created {args.role} account {email} ({user_id}).")


def main() -> None:
    parser = argparse.ArgumentParser(description="Provision Finacate users.")
    commands = parser.add_subparsers(dest="command", required=True)
    create = commands.add_parser("create-user")
    create.add_argument("--email", required=True)
    create.add_argument("--display-name", required=True)
    create.add_argument("--institution-id", required=True)
    create.add_argument(
        "--role",
        choices=("student", "educator", "admin"),
        required=True,
    )
    create.add_argument("--member-code")
    create.add_argument("--cohort-id")
    create.add_argument(
        "--virtual-grant",
        type=Decimal,
        default=Decimal("100000.00"),
        help="Starting virtual portfolio cash for student accounts.",
    )
    create.set_defaults(handler=create_user)

    args = parser.parse_args()
    args.handler(args)


if __name__ == "__main__":
    main()
