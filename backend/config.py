"""
Application Configuration
Uses pydantic-settings for env-based configuration
"""

from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import field_validator


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )

    # Database
    DATABASE_URL: str = "sqlite+aiosqlite:///./bikewala.db"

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

    @field_validator("JWT_SECRET")
    @classmethod
    def validate_jwt_secret(cls, v: str) -> str:
        """Ensure JWT_SECRET is changed in production"""
        if v == "bikewala-dev-secret-change-in-production":
            import warnings
            warnings.warn(
                "WARNING: Using default JWT_SECRET. This is only acceptable for development. "
                "Set JWT_SECRET environment variable in production.",
                RuntimeWarning
            )
        if len(v) < 32:
            raise ValueError("JWT_SECRET must be at least 32 characters long for security")
        return v


settings = Settings()
