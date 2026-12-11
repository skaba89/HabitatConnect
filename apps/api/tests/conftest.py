"""Shared pytest fixtures.

Most API tests connect as the compose/CI bootstrap user ``habitalink``
(Postgres superuser → RLS bypass). Marker ``rls_role`` exercises the real
application role ``habitalink_app`` (NOSUPERUSER / NOBYPASSRLS).
"""

from __future__ import annotations

import os
from urllib.parse import quote_plus, urlparse, urlunparse

import pytest
from sqlalchemy import create_engine, text

from app.db.rls import (
    APP_ROLE_NAME,
    APP_ROLE_PASSWORD_DEV,
    ensure_habitalink_app_role,
)

ADMIN_DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg://habitalink:habitalink_dev@127.0.0.1:5432/habitalink_test",
)


def _app_database_url(admin_url: str) -> str:
    override = os.getenv("DATABASE_URL_APP")
    if override:
        return override
    parsed = urlparse(admin_url)
    host = parsed.hostname or "127.0.0.1"
    port = parsed.port or 5432
    path = parsed.path or "/habitalink_test"
    user = quote_plus(APP_ROLE_NAME)
    password = quote_plus(APP_ROLE_PASSWORD_DEV)
    netloc = f"{user}:{password}@{host}:{port}"
    return urlunparse(
        (parsed.scheme or "postgresql+psycopg", netloc, path, "", "", "")
    )


APP_DATABASE_URL = _app_database_url(ADMIN_DATABASE_URL)


def pytest_configure(config: pytest.Config) -> None:
    config.addinivalue_line(
        "markers",
        "rls_role: org isolation under non-superuser DB role habitalink_app",
    )


@pytest.fixture(scope="session")
def admin_database_url() -> str:
    return ADMIN_DATABASE_URL


@pytest.fixture(scope="session")
def app_database_url() -> str:
    return APP_DATABASE_URL


@pytest.fixture(scope="session")
def rls_app_role_ready(admin_database_url: str) -> str:
    """Ensure ``habitalink_app`` exists; skip the suite if unavailable."""
    try:
        engine = create_engine(admin_database_url, future=True)
        with engine.connect() as conn:
            is_super = bool(
                conn.execute(
                    text("SELECT rolsuper FROM pg_roles WHERE rolname = current_user")
                ).scalar()
            )
            exists = bool(
                conn.execute(
                    text("SELECT 1 FROM pg_roles WHERE rolname = :name"),
                    {"name": APP_ROLE_NAME},
                ).scalar()
            )
        engine.dispose()

        if is_super:
            engine = create_engine(admin_database_url, future=True)
            with engine.begin() as conn:
                ensure_habitalink_app_role(conn)
            engine.dispose()
        elif not exists:
            pytest.skip(
                "habitalink_app missing and current DB user cannot CREATE ROLE"
            )

        app_engine = create_engine(APP_DATABASE_URL, future=True)
        with app_engine.connect() as conn:
            row = conn.execute(
                text(
                    """
                    SELECT current_user,
                           NOT rolsuper AND NOT rolbypassrls AS constrained
                    FROM pg_roles
                    WHERE rolname = current_user
                    """
                )
            ).one()
        app_engine.dispose()
        if row[0] != APP_ROLE_NAME or not row[1]:
            pytest.skip("could not open a constrained session as habitalink_app")
    except pytest.skip.Exception:
        raise
    except Exception as exc:  # noqa: BLE001 — local DEV may lack role/network
        pytest.skip(f"habitalink_app role unavailable: {exc}")
    return APP_ROLE_NAME
