"""
Application Configuration
Uses pydantic-settings for env-based configuration.
Supports development, staging, and production environments.
"""

import warnings
from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import field_validator, model_validator


BASE_DIR = Path(__file__).resolve().parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )

    # Environment
    ENVIRONMENT: Literal["development", "staging", "production"] = "development"
    LOG_LEVEL: str = "INFO"
    DEBUG: bool = False

    # Database
    DATABASE_URL: str = f"sqlite+aiosqlite:///{BASE_DIR / 'bikewala.db'}"

    # Razorpay
    RAZORPAY_KEY_ID: str = ""
    RAZORPAY_KEY_SECRET: str = ""
    RAZORPAY_WEBHOOK_SECRET: str = ""

    # CORS
    CORS_ORIGINS: list[str] = ["http://localhost:5173"]

    # JWT
    JWT_SECRET: str = "bikewala-dev-secret-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 1440  # 24 hours

    @field_validator("DEBUG", mode="before")
    @classmethod
    def parse_debug_flag(cls, v) -> bool:
        """Accept common deployment strings that may leak into DEBUG."""
        if isinstance(v, bool):
            return v
        if isinstance(v, str):
            normalized = v.strip().lower()
            if normalized in {"1", "true", "yes", "on", "debug"}:
                return True
            if normalized in {"0", "false", "no", "off", "release", "production", ""}:
                return False
        return bool(v)

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT == "production"

    @property
    def is_development(self) -> bool:
        return self.ENVIRONMENT == "development"

    @field_validator("JWT_SECRET")
    @classmethod
    def validate_jwt_secret(cls, v: str) -> str:
        """Ensure JWT_SECRET is long enough."""
        if v == "bikewala-dev-secret-change-in-production":
            warnings.warn(
                "WARNING: Using default JWT_SECRET. This is only acceptable for development. "
                "Set JWT_SECRET environment variable in production.",
                RuntimeWarning,
                stacklevel=2,
            )
        if len(v) < 32:
            raise ValueError("JWT_SECRET must be at least 32 characters long for security")
        return v

    @model_validator(mode="after")
    def validate_production_settings(self):
        """Validate cross-field production-only settings after .env is loaded."""
        if self.is_development:
            dev_origins = {
                "http://localhost:5173",
                "http://localhost:5174",
                "http://127.0.0.1:5173",
                "http://127.0.0.1:5174",
            }
            self.CORS_ORIGINS = list(dict.fromkeys([*self.CORS_ORIGINS, *dev_origins]))
            return self

        if not self.is_production:
            return self

        if self.JWT_SECRET == "bikewala-dev-secret-change-in-production":
            raise ValueError(
                "CRITICAL: Default JWT_SECRET cannot be used in production. "
                "Set a unique JWT_SECRET environment variable (min 32 chars)."
            )

        if "*" in self.CORS_ORIGINS:
            raise ValueError(
                "CORS_ORIGINS cannot contain '*' in production. "
                "Specify exact allowed origins."
            )

        razorpay_values = (
            self.RAZORPAY_KEY_ID,
            self.RAZORPAY_KEY_SECRET,
            self.RAZORPAY_WEBHOOK_SECRET,
        )
        if any(
            not value
            or "xxxx" in value.lower()
            or value.startswith("rzp_test")
            or value.startswith("pk_test")
            or value.startswith("sk_test")
            for value in razorpay_values
        ):
            raise ValueError(
                "Razorpay keys must be configured for production environment. "
                "Use production keys and set them via environment variables."
            )

        return self


settings = Settings()
