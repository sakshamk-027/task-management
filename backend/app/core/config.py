import logging
from typing import List, Optional

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

logger = logging.getLogger(__name__)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    # Project metadata
    PROJECT_NAME: str = "Stride API"
    VERSION: str = "0.1.0"
    API_V1_PREFIX: str = "/api"

    # Environment ("local", "dev", "staging", "prod"). When it starts with "local"
    # we apply local-friendly defaults (smaller pool, swagger on, etc.).
    ENVIRONMENT: Optional[str] = "local"

    # Database
    DATABASE_URL: Optional[str] = None

    # Auth (JWT)
    SECRET_KEY: Optional[str] = None
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    # CORS
    FRONTEND_ORIGIN: str = "http://localhost:3000"
    ALLOWED_ORIGINS: List[str] = []

    @property
    def is_local(self) -> bool:
        if not self.ENVIRONMENT:
            return False
        return self.ENVIRONMENT.lower().startswith("local")

    @property
    def cors_origins(self) -> List[str]:
        if self.ALLOWED_ORIGINS:
            return self.ALLOWED_ORIGINS
        return [self.FRONTEND_ORIGIN]

    @model_validator(mode="after")
    def _validate_required(self) -> "Settings":
        if not self.DATABASE_URL:
            logger.warning("DATABASE_URL is not set — the app will fail to connect to Postgres.")
        if not self.SECRET_KEY:
            logger.warning("SECRET_KEY is not set — JWTs cannot be signed.")
        return self


settings = Settings()
