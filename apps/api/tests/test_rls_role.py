"""Leadership security evidence: RLS org isolation under ``habitalink_app``.

These tests intentionally do **not** use the FastAPI TestClient path that
connects as the compose superuser. They login (or SET ROLE) as the
non-superuser application role so FORCE ROW LEVEL SECURITY is enforced.
"""

from __future__ import annotations

import uuid

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

from app.core.security import hash_password
from app.db.rls import APP_ROLE_NAME, bootstrap_rls_for_schema, set_current_org
from app.db.session import Base
from app.models.citizen import CitizenProfile, HousingApplication
from app.models.org import Organization, Role, User

pytestmark = pytest.mark.rls_role


@pytest.fixture()
def rls_db(admin_database_url, app_database_url, rls_app_role_ready):
    """Fresh schema + two orgs; yield (admin_engine, AppSession, ids, app_engine)."""
    admin_engine = create_engine(admin_database_url, future=True)
    with admin_engine.begin() as conn:
        conn.execute(text('CREATE EXTENSION IF NOT EXISTS "pgcrypto"'))
    Base.metadata.drop_all(bind=admin_engine)
    Base.metadata.create_all(bind=admin_engine)
    with admin_engine.begin() as conn:
        bootstrap_rls_for_schema(conn)

    AdminSession = sessionmaker(bind=admin_engine, autoflush=False, autocommit=False)
    db = AdminSession()
    try:
        org_a = Organization(
            code="RLS-ORG-A", name="Org A", kind="agency", country_code="GN"
        )
        org_b = Organization(
            code="RLS-ORG-B", name="Org B", kind="agency", country_code="GN"
        )
        db.add_all([org_a, org_b])
        db.flush()

        role_a = Role(
            organization_id=org_a.id,
            code="citizen",
            name="Citoyen",
            permissions="[]",
        )
        role_b = Role(
            organization_id=org_b.id,
            code="citizen",
            name="Citoyen",
            permissions="[]",
        )
        db.add_all([role_a, role_b])
        db.flush()

        user_a = User(
            organization_id=org_a.id,
            full_name="User A",
            email="a@rls.test",
            phone="+224600000001",
            password_hash=hash_password("Password!123"),
            space="citizen",
        )
        user_b = User(
            organization_id=org_b.id,
            full_name="User B",
            email="b@rls.test",
            phone="+224600000002",
            password_hash=hash_password("Password!123"),
            space="citizen",
        )
        db.add_all([user_a, user_b])
        db.flush()

        profile_a = CitizenProfile(
            organization_id=org_a.id,
            user_id=user_a.id,
            nationality="GN",
            household_size=2,
            kyc_status="pending",
        )
        profile_b = CitizenProfile(
            organization_id=org_b.id,
            user_id=user_b.id,
            nationality="GN",
            household_size=4,
            kyc_status="pending",
        )
        db.add_all([profile_a, profile_b])
        db.flush()

        app_a = HousingApplication(
            organization_id=org_a.id,
            citizen_profile_id=profile_a.id,
            reference=f"A-{uuid.uuid4().hex[:8]}",
            status="submitted",
            desired_typology="T2",
            is_submitted=True,
        )
        app_b = HousingApplication(
            organization_id=org_b.id,
            citizen_profile_id=profile_b.id,
            reference=f"B-{uuid.uuid4().hex[:8]}",
            status="submitted",
            desired_typology="T3",
            is_submitted=True,
        )
        db.add_all([app_a, app_b])
        db.commit()

        ids = {
            "org_a": str(org_a.id),
            "org_b": str(org_b.id),
            "user_a": str(user_a.id),
            "user_b": str(user_b.id),
            "app_a": str(app_a.id),
            "app_b": str(app_b.id),
        }
    finally:
        db.close()

    app_engine = create_engine(app_database_url, future=True)
    AppSession = sessionmaker(bind=app_engine, autoflush=False, autocommit=False)

    yield admin_engine, AppSession, ids, app_engine

    app_engine.dispose()
    Base.metadata.drop_all(bind=admin_engine)
    admin_engine.dispose()


def test_app_role_is_not_superuser(rls_app_role_ready, app_database_url):
    engine = create_engine(app_database_url, future=True)
    with engine.connect() as conn:
        row = conn.execute(
            text(
                """
                SELECT current_user, rolsuper, rolbypassrls
                FROM pg_roles
                WHERE rolname = current_user
                """
            )
        ).one()
    engine.dispose()
    assert row[0] == APP_ROLE_NAME
    assert row[1] is False
    assert row[2] is False


def test_org_isolation_login_as_habitalink_app(rls_db):
    _admin_engine, AppSession, ids, _app_engine = rls_db
    db = AppSession()
    try:
        # No tenant setting → policy USING fails → empty tenant tables
        assert db.query(User).count() == 0
        assert db.query(HousingApplication).count() == 0

        set_current_org(db, ids["org_a"])
        users_a = db.query(User).all()
        apps_a = db.query(HousingApplication).all()
        assert {str(u.id) for u in users_a} == {ids["user_a"]}
        assert {str(a.id) for a in apps_a} == {ids["app_a"]}
        assert all(str(u.organization_id) == ids["org_a"] for u in users_a)

        # Switch tenant within a new transaction
        db.rollback()
        set_current_org(db, ids["org_b"])
        users_b = db.query(User).all()
        apps_b = db.query(HousingApplication).all()
        assert {str(u.id) for u in users_b} == {ids["user_b"]}
        assert {str(a.id) for a in apps_b} == {ids["app_b"]}
        assert ids["user_a"] not in {str(u.id) for u in users_b}
        assert ids["app_a"] not in {str(a.id) for a in apps_b}
    finally:
        db.close()


def test_org_isolation_via_set_role(rls_db):
    """Same isolation when the bootstrap user SET ROLE habitalink_app."""
    admin_engine, _AppSession, ids, _app_engine = rls_db
    with admin_engine.begin() as conn:
        conn.execute(text(f"SET ROLE {APP_ROLE_NAME}"))
        who = conn.execute(text("SELECT current_user")).scalar()
        assert who == APP_ROLE_NAME

        conn.execute(
            text("SELECT set_config('app.current_org_id', :org_id, true)"),
            {"org_id": ids["org_a"]},
        )
        rows = conn.execute(text("SELECT id::text FROM users ORDER BY email")).fetchall()
        assert [r[0] for r in rows] == [ids["user_a"]]

        apps = conn.execute(
            text("SELECT id::text FROM housing_applications")
        ).fetchall()
        assert [r[0] for r in apps] == [ids["app_a"]]

        conn.execute(text("RESET ROLE"))


def test_with_check_blocks_cross_org_insert(rls_db):
    _admin_engine, AppSession, ids, _app_engine = rls_db
    db = AppSession()
    try:
        set_current_org(db, ids["org_a"])
        with pytest.raises(Exception, match="row-level security"):
            db.execute(
                text(
                    """
                    INSERT INTO users (
                        id, organization_id, full_name, email, phone,
                        password_hash, space, is_active, is_superadmin, mfa_enabled,
                        created_at, updated_at
                    ) VALUES (
                        gen_random_uuid(),
                        CAST(:org_b AS uuid),
                        'Evil',
                        'evil@rls.test',
                        '+224600000099',
                        'x',
                        'citizen',
                        true,
                        false,
                        false,
                        now(),
                        now()
                    )
                    """
                ),
                {"org_b": ids["org_b"]},
            )
            db.commit()
        db.rollback()

        set_current_org(db, ids["org_a"])
        db.execute(
            text(
                """
                INSERT INTO users (
                    id, organization_id, full_name, email, phone,
                    password_hash, space, is_active, is_superadmin, mfa_enabled,
                    created_at, updated_at
                ) VALUES (
                    gen_random_uuid(),
                    CAST(:org_a AS uuid),
                    'Ok',
                    'ok@rls.test',
                    '+224600000088',
                    'x',
                    'citizen',
                    true,
                    false,
                    false,
                    now(),
                    now()
                )
                """
            ),
            {"org_a": ids["org_a"]},
        )
        db.commit()
        # Transaction-local GUC cleared after commit — restore tenant context.
        set_current_org(db, ids["org_a"])
        assert db.query(User).filter(User.email == "ok@rls.test").count() == 1
    finally:
        db.close()
