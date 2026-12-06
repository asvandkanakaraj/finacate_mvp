from functools import lru_cache

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_url: SecretStr = SecretStr("")
    jwt_secret_key: SecretStr = SecretStr("")
    access_token_expire_minutes: int = 30
    cors_origins: list[str] = Field(default_factory=list)

    @field_validator("access_token_expire_minutes")
    @classmethod
    def validate_token_expiry(cls, value: int) -> int:
        if value < 1 or value > 1440:
            raise ValueError("Access-token expiry must be between 1 and 1440 minutes.")
        return value

    def validate_runtime(self) -> None:
        if not self.database_url.get_secret_value():
            raise RuntimeError("DATABASE_URL must be set.")
        if len(self.jwt_secret_key.get_secret_value()) < 32:
            raise RuntimeError("JWT_SECRET_KEY must contain at least 32 characters.")


@lru_cache
def get_settings() -> Settings:
    return Settings()
