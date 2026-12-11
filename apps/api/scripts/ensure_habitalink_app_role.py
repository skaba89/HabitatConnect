#!/usr/bin/env python3
"""CI / local helper: create constrained role ``habitalink_app`` (DEV password).

Usage (from apps/api, PYTHONPATH=.):

    python scripts/ensure_habitalink_app_role.py
"""

from __future__ import annotations

import os
import sys

from sqlalchemy import create_engine

from app.db.rls import APP_ROLE_NAME, ensure_habitalink_app_role


def main() -> int:
    url = os.getenv(
        "DATABASE_URL",
        "postgresql+psycopg://habitalink:habitalink_dev@127.0.0.1:5432/habitalink_test",
    )
    engine = create_engine(url, future=True)
    with engine.begin() as conn:
        ensure_habitalink_app_role(conn)
    engine.dispose()
    print(f"OK: role {APP_ROLE_NAME} ready (NOSUPERUSER, NOBYPASSRLS)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
