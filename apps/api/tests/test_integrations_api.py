"""Tests API /api/v1/integrations — auth/RBAC + registre stub."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

from app.core.security import hash_password
from app.db.session import Base, get_db
from app.integrations.registry import reset_registry_for_tests
from app.main import create_app
from app.models.org import Organization, Role, User, UserRole

TEST_DB = "postgresql+psycopg://habitalink:habitalink_dev@127.0.0.1:5432/habitalink_test"

EXPECTED_IDS = {
    "dsig_ai_gateway",
    "kora_finance",
    "sms_gateway",
    "email_gateway",
    "mobile_money",
}


@pytest.fixture()
def client():
    reset_registry_for_tests()
    engine = create_engine(TEST_DB, future=True)
    with engine.begin() as conn:
        conn.execute(text('CREATE EXTENSION IF NOT EXISTS "pgcrypto"'))
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    TestingSession = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    db = TestingSession()
    org = Organization(code="AGUIFIL-DEMO", name="Demo", kind="agency", country_code="GN")
    db.add(org)
    db.flush()
    roles = {
        code: Role(organization_id=org.id, code=code, name=code, permissions="[]")
        for code in ("citizen", "admin", "director", "finance_officer")
    }
    db.add_all(roles.values())
    db.flush()
    for email, space in [
        ("citizen@test.local", "citizen"),
        ("admin@test.local", "admin"),
        ("finance@test.local", "finance_officer"),
    ]:
        u = User(
            organization_id=org.id,
            full_name=space,
            email=email,
            phone=email,
            password_hash=hash_password("Password!123"),
            space=space,
        )
        db.add(u)
        db.flush()
        db.add(UserRole(user_id=u.id, role_id=roles[space].id))
    db.commit()
    db.close()

    def _override():
        session = TestingSession()
        try:
            yield session
        finally:
            session.close()

    app = create_app()
    app.dependency_overrides[get_db] = _override
    with TestClient(app) as c:
        yield c
    Base.metadata.drop_all(bind=engine)
    reset_registry_for_tests()


def _login(client: TestClient, email: str) -> dict:
    r = client.post(
        "/api/v1/auth/login",
        json={
            "identifier": email,
            "password": "Password!123",
            "organization_code": "AGUIFIL-DEMO",
        },
    )
    assert r.status_code == 200
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def test_integrations_requires_auth(client: TestClient) -> None:
    assert client.get("/api/v1/integrations").status_code == 401


def test_citizen_forbidden(client: TestClient) -> None:
    headers = _login(client, "citizen@test.local")
    assert client.get("/api/v1/integrations", headers=headers).status_code == 403


def test_list_integrations_admin(client: TestClient) -> None:
    headers = _login(client, "admin@test.local")
    r = client.get("/api/v1/integrations", headers=headers)
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["live_master_enabled"] is False
    ids = {item["id"] for item in body["integrations"]}
    assert ids == EXPECTED_IDS
    for item in body["integrations"]:
        assert item["status"] == "stub"
        assert item["live_enabled"] is False


def test_health_and_contract(client: TestClient) -> None:
    headers = _login(client, "finance@test.local")
    for adapter_id in EXPECTED_IDS:
        health = client.get(
            f"/api/v1/integrations/{adapter_id}/health", headers=headers
        )
        assert health.status_code == 200, health.text
        h = health.json()
        assert h["outcome"] == "success"
        assert h["live_network_used"] is False

        contract = client.get(
            f"/api/v1/integrations/{adapter_id}/contract", headers=headers
        )
        assert contract.status_code == 200, contract.text
        c = contract.json()
        assert c["id"] == adapter_id
        assert c["contract"]["default_live"] is False


def test_unknown_adapter_404(client: TestClient) -> None:
    headers = _login(client, "admin@test.local")
    assert (
        client.get("/api/v1/integrations/tender360/health", headers=headers).status_code
        == 404
    )
    assert (
        client.get(
            "/api/v1/integrations/tender360/contract", headers=headers
        ).status_code
        == 404
    )


def test_mobile_money_health_aligns_naming(client: TestClient) -> None:
    headers = _login(client, "admin@test.local")
    r = client.get("/api/v1/integrations/mobile_money/health", headers=headers)
    assert r.status_code == 200
    body = r.json()
    assert body["reference"].startswith("MM-STUB-")
    assert body["data"]["provider_alias"] == "mobile_money_stub"
