import io

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

from app.core.security import hash_password
from app.db.session import Base, get_db
from app.main import create_app
from app.models.citizen import CitizenProfile
from app.models.eligibility import EligibilityRuleSet
from app.models.org import Organization, Role, User, UserRole
import json
from datetime import UTC, datetime

TEST_DB = "postgresql+psycopg://habitalink:habitalink_dev@127.0.0.1:5432/habitalink_test"


@pytest.fixture()
def client():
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
    role_c = Role(organization_id=org.id, code="citizen", name="Citoyen", permissions="[]")
    role_i = Role(organization_id=org.id, code="instructor", name="Instructeur", permissions="[]")
    db.add_all([role_c, role_i])
    db.flush()
    citizen = User(
        organization_id=org.id,
        full_name="Citoyen",
        phone="+224600000001",
        email="c2@test.local",
        password_hash=hash_password("Password!123"),
        space="citizen",
    )
    instructor = User(
        organization_id=org.id,
        full_name="Instructeur",
        phone="+224600000002",
        email="i2@test.local",
        password_hash=hash_password("Password!123"),
        space="instructor",
    )
    db.add_all([citizen, instructor])
    db.flush()
    db.add_all(
        [
            UserRole(user_id=citizen.id, role_id=role_c.id),
            UserRole(user_id=instructor.id, role_id=role_i.id),
            CitizenProfile(
                organization_id=org.id,
                user_id=citizen.id,
                nationality="GN",
                household_size=2,
                kyc_status="verified",
                monthly_income_gnf=5000000,
            ),
            EligibilityRuleSet(
                organization_id=org.id,
                code="demo",
                name="Demo",
                version=1,
                is_active=True,
                rules_json=json.dumps(
                    [
                        {"code": "NAT", "type": "nationality_equals", "value": "GN"},
                        {"code": "KYC", "type": "kyc_status_in", "values": ["verified"]},
                        {"code": "SUB", "type": "application_submitted"},
                    ]
                ),
                published_at=datetime.now(UTC),
            ),
        ]
    )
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


def test_document_upload_and_claim_flow(client: TestClient) -> None:
    headers = _login(client, "c2@test.local")
    files = {
        "file": ("id.png", io.BytesIO(b"\x89PNG\r\n\x1a\nfake"), "image/png"),
    }
    data = {"doc_type": "kyc_id", "title": "Pièce d'identité"}
    up = client.post("/api/v1/documents/upload", headers=headers, data=data, files=files)
    assert up.status_code == 201
    assert up.json()["doc_type"] == "kyc_id"

    claim = client.post(
        "/api/v1/claims",
        headers=headers,
        json={
            "claim_type": "information",
            "subject": "Question sur mon dossier",
            "body": "Je souhaite un point de situation.",
        },
    )
    assert claim.status_code == 201

    notifs = client.get("/api/v1/notifications/mine", headers=headers)
    assert notifs.status_code == 200


def test_eligibility_evaluate_and_human_decision(client: TestClient) -> None:
    c_headers = _login(client, "c2@test.local")
    app = client.post(
        "/api/v1/applications",
        headers=c_headers,
        json={"desired_typology": "T2", "desired_region": "Kindia"},
    )
    assert app.status_code == 201
    app_id = app.json()["id"]
    assert client.post(f"/api/v1/applications/{app_id}/submit", headers=c_headers).status_code == 200

    i_headers = _login(client, "i2@test.local")
    ev = client.post(
        "/api/v1/eligibility/evaluate",
        headers=i_headers,
        json={"application_id": app_id},
    )
    assert ev.status_code == 200
    body = ev.json()
    assert body["result"] == "eligible"
    assert body["human_decision"] is None

    decision = client.post(
        f"/api/v1/eligibility/evaluations/{body['id']}/human-decision",
        headers=i_headers,
        json={
            "human_decision": "confirmed_eligible",
            "human_notes": "Validation humaine de démonstration",
        },
    )
    assert decision.status_code == 200
    assert decision.json()["human_decision"] == "confirmed_eligible"
