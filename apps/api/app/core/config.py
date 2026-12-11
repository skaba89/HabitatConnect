from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "HabitaLink 360 API"
    app_version: str = "0.1.0"
    environment: str = "dev"
    api_v1_prefix: str = "/api/v1"
    secret_key: str = "dev-only-change-me-habitalink-360"
    access_token_expire_minutes: int = 60
    refresh_token_expire_days: int = 7
    database_url: str = (
        "postgresql+psycopg://habitalink:habitalink_dev@127.0.0.1:5432/habitalink"
    )
    redis_url: str = "redis://127.0.0.1:6379/0"
    cors_origins: str = "http://127.0.0.1:3456,http://localhost:3456"
    default_currency: str = "GNF"
    default_timezone: str = "Africa/Conakry"
    cookie_secure: bool = False
    cookie_samesite: str = "lax"
    storage_root: str = "./data/uploads"
    max_upload_bytes: int = 5_000_000

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
