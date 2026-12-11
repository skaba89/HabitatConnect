from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

from app.core.security import hash_password
from app.db.session import Base, get_db
from app.main import create_app
from app.models.citizen import CitizenProfile
from app.models.org import Organization, Role, User, UserRole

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
    role = Role(organization_id=org.id, code="citizen", name="Citoyen", permissions="[]")
    instr = Role(
        organization_id=org.id, code="instructor", name="Instructeur", permissions="[]"
    )
    db.add_all([role, instr])
    db.flush()
    citizen = User(
        organization_id=org.id,
        full_name="Test Citoyen",
        phone="+224611111111",
        email="c@test.local",
        password_hash=hash_password("Password!123"),
        space="citizen",
    )
    instructor = User(
        organization_id=org.id,
        full_name="Test Instructeur",
        phone="+224622222222",
        email="i@test.local",
        password_hash=hash_password("Password!123"),
        space="instructor",
    )
    db.add_all([citizen, instructor])
    db.flush()
    db.add_all(
        [
            UserRole(user_id=citizen.id, role_id=role.id),
            UserRole(user_id=instructor.id, role_id=instr.id),
            CitizenProfile(
                organization_id=org.id,
                user_id=citizen.id,
                nationality="GN",
                household_size=3,
                kyc_status="pending",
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


def test_health(client: TestClient) -> None:
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_login_and_application_flow(client: TestClient) -> None:
    login = client.post(
        "/api/v1/auth/login",
        json={
            "identifier": "c@test.local",
            "password": "Password!123",
            "organization_code": "AGUIFIL-DEMO",
        },
    )
    assert login.status_code == 200
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    created = client.post(
        "/api/v1/applications",
        headers=headers,
        json={
            "desired_typology": "T3",
            "desired_region": "Conakry",
            "desired_commune": "Sonfonia",
            "requested_amount_gnf": "250000000",
        },
    )
    assert created.status_code == 201
    app_id = created.json()["id"]

    submitted = client.post(f"/api/v1/applications/{app_id}/submit", headers=headers)
    assert submitted.status_code == 200
    assert submitted.json()["status"] == "submitted"

    sim = client.post(
        "/api/v1/finance/simulations",
        headers=headers,
        json={
            "principal_gnf": "250000000",
            "annual_rate_percent": "7.5",
            "term_months": 240,
            "down_payment_gnf": "25000000",
            "application_id": app_id,
        },
    )
    assert sim.status_code == 200
    body = sim.json()
    assert Decimal(body["monthly_payment_gnf"]) > 0
    assert body["currency"] == "GNF"

    # Instructor can see inbox; citizen cannot
    forbidden = client.get("/api/v1/applications/inbox", headers=headers)
    assert forbidden.status_code == 403

    instr_login = client.post(
        "/api/v1/auth/login",
        json={
            "identifier": "i@test.local",
            "password": "Password!123",
            "organization_code": "AGUIFIL-DEMO",
        },
    )
    instr_headers = {"Authorization": f"Bearer {instr_login.json()['access_token']}"}
    inbox = client.get("/api/v1/applications/inbox", headers=instr_headers)
    assert inbox.status_code == 200
    assert len(inbox.json()) >= 1


def test_cross_site_mutation_blocked(client: TestClient) -> None:
    r = client.post(
        "/api/v1/auth/login",
        headers={"Sec-Fetch-Site": "cross-site"},
        json={
            "identifier": "c@test.local",
            "password": "Password!123",
            "organization_code": "AGUIFIL-DEMO",
        },
    )
    assert r.status_code == 403
