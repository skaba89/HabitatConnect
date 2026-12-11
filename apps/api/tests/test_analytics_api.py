"""BI direction — agrégats analytics lecture seule."""

from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

from app.core.security import hash_password
from app.db.session import Base, get_db
from app.main import create_app
from app.models.citizen import CitizenProfile, HousingApplication
from app.models.immobilier import HousingProgram, HousingUnit, UnitAttribution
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

    def _user(email: str, space: str) -> User:
        role = Role(
            organization_id=org.id, code=space, name=space, permissions="[]"
        )
        db.add(role)
        db.flush()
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
        db.add(UserRole(user_id=u.id, role_id=role.id))
        return u

    director = _user("direction@test.local", "director")
    instructor = _user("instructeur@test.local", "instructor")
    citizen_user = _user("citoyen@test.local", "citizen")
    profile = CitizenProfile(
        organization_id=org.id,
        user_id=citizen_user.id,
        nationality="GN",
        household_size=2,
        kyc_status="verified",
        monthly_income_gnf=Decimal("3000000"),
    )
    db.add(profile)
    db.flush()

    program = HousingProgram(
        organization_id=org.id,
        code="PRG-BI",
        name="Programme BI",
        commune="Kaloum",
        region="Conakry",
        status="active",
        planned_units=10,
    )
    db.add(program)
    db.flush()

    unit = HousingUnit(
        organization_id=org.id,
        housing_program_id=program.id,
        code="U-01",
        typology="T3",
        surface_m2=Decimal("75"),
        price_gnf=Decimal("150000000"),
        status="available",
    )
    db.add(unit)
    db.flush()

    app_row = HousingApplication(
        organization_id=org.id,
        citizen_profile_id=profile.id,
        reference="HL-BI-001",
        status="under_review",
        eligibility_status="pending",
        is_submitted=True,
        desired_region="Conakry",
        desired_commune="Kaloum",
    )
    db.add(app_row)
    db.flush()

    attribution = UnitAttribution(
        organization_id=org.id,
        housing_unit_id=unit.id,
        citizen_profile_id=profile.id,
        housing_application_id=app_row.id,
        reference="ATTR-BI-001",
        status="proposed",
        proposed_by_user_id=instructor.id,
    )
    db.add(attribution)
    director_email = director.email
    instructor_email = instructor.email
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
        c.test_director = director_email  # type: ignore[attr-defined]
        c.test_instructor = instructor_email  # type: ignore[attr-defined]
        yield c
    Base.metadata.drop_all(bind=engine)


def _login(client: TestClient, email: str) -> str:
    r = client.post(
        "/api/v1/auth/login",
        json={
            "identifier": email,
            "password": "Password!123",
            "organization_code": "AGUIFIL-DEMO",
        },
    )
    assert r.status_code == 200, r.text
    return r.json()["access_token"]


def test_direction_cockpit_requires_auth(client: TestClient) -> None:
    r = client.get("/api/v1/analytics/direction")
    assert r.status_code == 401


def test_direction_cockpit_forbids_instructor(client: TestClient) -> None:
    token = _login(client, client.test_instructor)  # type: ignore[attr-defined]
    r = client.get(
        "/api/v1/analytics/direction",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert r.status_code == 403


def test_direction_cockpit_aggregates(client: TestClient) -> None:
    token = _login(client, client.test_director)  # type: ignore[attr-defined]
    r = client.get(
        "/api/v1/analytics/direction",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["org"]["citizens"] == 1
    assert body["org"]["submitted_applications"] == 1
    assert body["portfolio"]["programs_total"] == 1
    assert body["portfolio"]["programs_active"] == 1
    assert body["portfolio"]["units_total"] == 1
    assert body["portfolio"]["available_units"] == 1
    assert body["instruction"]["submitted_total"] == 1
    assert body["attributions"]["total"] == 1
    assert body["attributions"]["pending_decision"] == 1
    assert body["collections"]["available"] is False
    assert isinstance(body["instruction"]["aging"], list)
    assert len(body["instruction"]["aging"]) == 4
