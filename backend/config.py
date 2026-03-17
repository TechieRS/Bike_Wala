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

    @field_validator("RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET")
    @classmethod
    def validate_razorpay_keys(cls, v: str) -> str:
        """BUG FIX #28: Validate that Razorpay keys are not placeholder/unconfigured in production"""
        import os
        # Only validate in production environment
        if os.getenv("ENVIRONMENT") == "production":
            if not v or "xxxx" in v or v.startswith("pk_test") or v.startswith("sk_test"):
                raise ValueError(
                    "Razorpay keys must be configured for production environment. "
                    "Use production keys (pk_live, sk_live) and set via environment variables."
                )
        return v


settings = Settings()
