from uuid import uuid4

import jwt
import pytest
from pydantic import SecretStr

from app.core.config import Settings
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)


def test_password_hash_verifies_only_the_original_password() -> None:
    encoded = hash_password("strong-test-password")

    assert verify_password("strong-test-password", encoded)
    assert not verify_password("different-password", encoded)
    assert not verify_password("strong-test-password", None)


def test_access_token_round_trips_user_identity() -> None:
    settings = Settings(jwt_secret_key=SecretStr("x" * 48))
    user_id = uuid4()

    token = create_access_token(user_id, settings)

    assert decode_access_token(token, settings) == user_id


def test_access_token_rejects_tampering() -> None:
    settings = Settings(jwt_secret_key=SecretStr("x" * 48))
    token = create_access_token(uuid4(), settings)
    encoded_header, encoded_payload, encoded_signature = token.split(".")
    tampered = ".".join(
        (encoded_header, encoded_payload, "A" + encoded_signature[1:])
    )

    with pytest.raises(jwt.InvalidTokenError):
        decode_access_token(tampered, settings)


def test_access_token_requires_a_strong_secret() -> None:
    settings = Settings(jwt_secret_key=SecretStr("too-short"))

    with pytest.raises(RuntimeError, match="32 characters"):
        create_access_token(uuid4(), settings)
