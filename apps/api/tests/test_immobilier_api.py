"""V31–V40 — programmes, parcelles, logements, attributions (HITL), isolation org."""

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

    org_a = Organization(code="AGUIFIL-DEMO", name="Demo A", kind="agency", country_code="GN")
    org_b = Organization(code="OTHER-ORG", name="Demo B", kind="agency", country_code="GN")
    db.add_all([org_a, org_b])
    db.flush()

    def _user(org, email, space, role_code):
        role = Role(
            organization_id=org.id, code=role_code, name=role_code, permissions="[]"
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
            is_superadmin=(space == "admin"),
        )
        db.add(u)
        db.flush()
        db.add(UserRole(user_id=u.id, role_id=role.id))
        return u

    promoter = _user(org_a, "promoteur@test.local", "promoter", "promoter")
    land = _user(org_a, "foncier@test.local", "land_officer", "land_officer")
    director = _user(org_a, "direction@test.local", "director", "director")
    instructor = _user(org_a, "instructeur@test.local", "instructor", "instructor")
    other_promoter = _user(org_b, "other@test.local", "promoter", "promoter")

    citizen_user = _user(org_a, "citoyen@test.local", "citizen", "citizen")
    profile = CitizenProfile(
        organization_id=org_a.id,
        user_id=citizen_user.id,
        nationality="GN",
        household_size=3,
        kyc_status="verified",
        monthly_income_gnf=Decimal("4500000"),
    )
    db.add(profile)
    db.commit()

    ids = {
        "org_a": str(org_a.id),
        "org_b": str(org_b.id),
        "citizen_profile_id": str(profile.id),
        "promoter_id": str(promoter.id),
        "land_id": str(land.id),
        "director_id": str(director.id),
        "instructor_id": str(instructor.id),
        "other_promoter_id": str(other_promoter.id),
    }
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
        c.test_ids = ids  # type: ignore[attr-defined]
        yield c
    Base.metadata.drop_all(bind=engine)


def _login(client: TestClient, email: str, org_code: str = "AGUIFIL-DEMO") -> dict:
    r = client.post(
        "/api/v1/auth/login",
        json={
            "identifier": email,
            "password": "Password!123",
            "organization_code": org_code,
        },
    )
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def test_program_parcel_unit_crud_and_org_isolation(client: TestClient) -> None:
    ids = client.test_ids  # type: ignore[attr-defined]
    p_headers = _login(client, "promoteur@test.local")

    created = client.post(
        "/api/v1/immobilier/programs",
        headers=p_headers,
        json={
            "code": "PROG-A",
            "name": "Programme A",
            "commune": "Kaloum",
            "region": "Conakry",
            "status": "active",
            "planned_units": 10,
            "promoter_name": "Promoteur Test",
        },
    )
    assert created.status_code == 201, created.text
    program_id = created.json()["id"]

    listed = client.get("/api/v1/immobilier/programs", headers=p_headers)
    assert listed.status_code == 200
    assert len(listed.json()) == 1

    detail = client.get(f"/api/v1/immobilier/programs/{program_id}", headers=p_headers)
    assert detail.status_code == 200
    assert detail.json()["code"] == "PROG-A"

    land_headers = _login(client, "foncier@test.local")
    parcel = client.post(
        "/api/v1/immobilier/parcels",
        headers=land_headers,
        json={
            "housing_program_id": program_id,
            "cadastral_ref": "CAD-001",
            "commune": "Kaloum",
            "area_m2": "1500.25",
            "status": "secured",
        },
    )
    assert parcel.status_code == 201, parcel.text
    parcel_id = parcel.json()["id"]
    assert parcel.json()["area_m2"] == "1500.25"

    unit = client.post(
        "/api/v1/immobilier/units",
        headers=p_headers,
        json={
            "housing_program_id": program_id,
            "land_parcel_id": parcel_id,
            "code": "U-T2-01",
            "typology": "T2",
            "surface_m2": "55.00",
            "price_gnf": "175000000.50",
            "status": "available",
        },
    )
    assert unit.status_code == 201, unit.text
    body = unit.json()
    assert body["price_gnf"] == "175000000.50"
    assert Decimal(body["price_gnf"]) == Decimal("175000000.50")
    unit_id = body["id"]

    # Org B cannot see Org A program
    other = _login(client, "other@test.local", org_code="OTHER-ORG")
    leak = client.get(f"/api/v1/immobilier/programs/{program_id}", headers=other)
    assert leak.status_code == 404
    leak_list = client.get("/api/v1/immobilier/programs", headers=other)
    assert leak_list.status_code == 200
    assert leak_list.json() == []

    # Org B cannot update Org A unit
    forbidden = client.patch(
        f"/api/v1/immobilier/units/{unit_id}",
        headers=other,
        json={"price_gnf": "1.00"},
    )
    assert forbidden.status_code == 404

    # Cross-org parcel create against foreign program fails
    cross = client.post(
        "/api/v1/immobilier/parcels",
        headers=other,
        json={
            "housing_program_id": program_id,
            "cadastral_ref": "CAD-X",
            "commune": "Elsewhere",
            "area_m2": "100.00",
        },
    )
    assert cross.status_code == 404

    # Citizen can list available units only
    c_headers = _login(client, "citoyen@test.local")
    units = client.get("/api/v1/immobilier/units", headers=c_headers)
    assert units.status_code == 200
    assert any(u["id"] == unit_id for u in units.json())
    assert ids["citizen_profile_id"]


def test_attribution_human_in_the_loop(client: TestClient) -> None:
    ids = client.test_ids  # type: ignore[attr-defined]
    p_headers = _login(client, "promoteur@test.local")
    i_headers = _login(client, "instructeur@test.local")
    d_headers = _login(client, "direction@test.local")

    program = client.post(
        "/api/v1/immobilier/programs",
        headers=p_headers,
        json={
            "code": "PROG-ATT",
            "name": "Attribution Demo",
            "commune": "Dixinn",
            "planned_units": 2,
            "status": "active",
        },
    ).json()

    unit = client.post(
        "/api/v1/immobilier/units",
        headers=p_headers,
        json={
            "housing_program_id": program["id"],
            "code": "ATT-U1",
            "typology": "T3",
            "surface_m2": "72.00",
            "price_gnf": "210000000.00",
            "status": "available",
        },
    ).json()

    # Propose by instructor
    proposed = client.post(
        "/api/v1/immobilier/attributions/propose",
        headers=i_headers,
        json={
            "housing_unit_id": unit["id"],
            "citizen_profile_id": ids["citizen_profile_id"],
            "proposal_notes": "Proposition synthèse",
        },
    )
    assert proposed.status_code == 201, proposed.text
    attribution = proposed.json()
    assert attribution["status"] == "proposed"
    attribution_id = attribution["id"]

    unit_after = client.get(
        f"/api/v1/immobilier/units/{unit['id']}", headers=p_headers
    ).json()
    assert unit_after["status"] == "reserved"

    # Instructor cannot decide (RBAC) — attribution never fully automatic
    instructor_decide = client.post(
        f"/api/v1/immobilier/attributions/{attribution_id}/decision",
        headers=i_headers,
        json={"decision": "approved"},
    )
    assert instructor_decide.status_code == 403

    # Director decides approve (distinct human)
    approved = client.post(
        f"/api/v1/immobilier/attributions/{attribution_id}/decision",
        headers=d_headers,
        json={"decision": "approved", "decision_notes": "Validé en commission"},
    )
    assert approved.status_code == 200, approved.text
    assert approved.json()["status"] == "approved"
    assert approved.json()["decided_by_user_id"] is not None

    unit_final = client.get(
        f"/api/v1/immobilier/units/{unit['id']}", headers=p_headers
    ).json()
    assert unit_final["status"] == "attributed"

    # Cannot re-decide
    again = client.post(
        f"/api/v1/immobilier/attributions/{attribution_id}/decision",
        headers=d_headers,
        json={"decision": "rejected"},
    )
    assert again.status_code == 409

    # Dual-control: same director cannot propose then approve
    unit2 = client.post(
        "/api/v1/immobilier/units",
        headers=p_headers,
        json={
            "housing_program_id": program["id"],
            "code": "ATT-U2",
            "typology": "T2",
            "surface_m2": "50.00",
            "price_gnf": "160000000.00",
            "status": "available",
        },
    ).json()
    proposed2 = client.post(
        "/api/v1/immobilier/attributions/propose",
        headers=d_headers,
        json={
            "housing_unit_id": unit2["id"],
            "citizen_profile_id": ids["citizen_profile_id"],
        },
    )
    assert proposed2.status_code == 201, proposed2.text
    self_approve = client.post(
        f"/api/v1/immobilier/attributions/{proposed2.json()['id']}/decision",
        headers=d_headers,
        json={"decision": "approved"},
    )
    assert self_approve.status_code == 403
    assert "distinct" in self_approve.json()["detail"].lower() or "boucle" in self_approve.json()[
        "detail"
    ].lower()


def test_attribution_reject_releases_unit(client: TestClient) -> None:
    ids = client.test_ids  # type: ignore[attr-defined]
    p_headers = _login(client, "promoteur@test.local")
    i_headers = _login(client, "instructeur@test.local")
    d_headers = _login(client, "direction@test.local")

    program = client.post(
        "/api/v1/immobilier/programs",
        headers=p_headers,
        json={
            "code": "PROG-REJ",
            "name": "Reject Demo",
            "commune": "Matam",
            "status": "active",
        },
    ).json()
    unit = client.post(
        "/api/v1/immobilier/units",
        headers=p_headers,
        json={
            "housing_program_id": program["id"],
            "code": "REJ-U1",
            "typology": "T2",
            "surface_m2": "50.00",
            "price_gnf": "150000000.00",
            "status": "available",
        },
    ).json()

    proposed = client.post(
        "/api/v1/immobilier/attributions/propose",
        headers=i_headers,
        json={
            "housing_unit_id": unit["id"],
            "citizen_profile_id": ids["citizen_profile_id"],
        },
    ).json()

    rejected = client.post(
        f"/api/v1/immobilier/attributions/{proposed['id']}/decision",
        headers=d_headers,
        json={"decision": "rejected", "decision_notes": "Dossier incomplet"},
    )
    assert rejected.status_code == 200
    assert rejected.json()["status"] == "rejected"

    unit_final = client.get(
        f"/api/v1/immobilier/units/{unit['id']}", headers=p_headers
    ).json()
    assert unit_final["status"] == "available"


def test_land_registry_and_decimal_prices(client: TestClient) -> None:
    p_headers = _login(client, "promoteur@test.local")
    land_headers = _login(client, "foncier@test.local")

    program = client.post(
        "/api/v1/immobilier/programs",
        headers=p_headers,
        json={
            "code": "PROG-REG",
            "name": "Registry Demo",
            "commune": "Ratoma",
            "status": "active",
        },
    ).json()
    parcel = client.post(
        "/api/v1/immobilier/parcels",
        headers=land_headers,
        json={
            "housing_program_id": program["id"],
            "cadastral_ref": "CAD-REG-1",
            "commune": "Ratoma",
            "area_m2": "999.99",
            "status": "titled",
            "title_number": "TF-TEST-1",
        },
    ).json()

    record = client.post(
        "/api/v1/immobilier/land-registry",
        headers=land_headers,
        json={
            "land_parcel_id": parcel["id"],
            "record_type": "title",
            "reference": "REG-1",
            "holder_name": "Org Demo",
            "recorded_on": "2026-01-15",
        },
    )
    assert record.status_code == 201, record.text
    assert record.json()["reference"] == "REG-1"

    unit = client.post(
        "/api/v1/immobilier/units",
        headers=p_headers,
        json={
            "housing_program_id": program["id"],
            "land_parcel_id": parcel["id"],
            "code": "PRICE-1",
            "typology": "T1",
            "surface_m2": "40.10",
            "price_gnf": "123456789.12",
            "status": "available",
        },
    )
    assert unit.status_code == 201
    price = Decimal(unit.json()["price_gnf"])
    assert price == Decimal("123456789.12")
    # Ensure JSON did not float-corrupt
    assert "." in unit.json()["price_gnf"]
    assert unit.json()["price_gnf"].endswith("12")
