from datetime import date, timedelta
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

from app.core.security import hash_password
from app.db.session import Base, get_db
from app.main import create_app
from app.models.citizen import CitizenProfile, HousingApplication
from app.models.lending import BankPartner, GuaranteeFund, LoanAgreement, LoanApplication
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
    roles = {
        code: Role(organization_id=org.id, code=code, name=code, permissions="[]")
        for code in ("citizen", "finance_officer", "director", "bank_partner")
    }
    db.add_all(roles.values())
    db.flush()
    users = {}
    for email, space in [
        ("c@test.local", "citizen"),
        ("f@test.local", "finance_officer"),
        ("d@test.local", "director"),
        ("b@test.local", "bank_partner"),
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
        users[space] = u
    profile = CitizenProfile(
        organization_id=org.id,
        user_id=users["citizen"].id,
        nationality="GN",
        household_size=2,
        kyc_status="verified",
        monthly_income_gnf=Decimal("5000000"),
    )
    db.add(profile)
    db.flush()
    housing = HousingApplication(
        organization_id=org.id,
        citizen_profile_id=profile.id,
        reference="HL-COM-1",
        status="submitted",
        is_submitted=True,
        desired_region="Conakry",
        requested_amount_gnf=Decimal("200000000"),
    )
    bank = BankPartner(
        organization_id=org.id, code="BANK1", name="Bank One", is_active=True
    )
    fund = GuaranteeFund(
        organization_id=org.id,
        code="FGF",
        name="Fund",
        ceiling_gnf=Decimal("1000000000"),
        committed_gnf=Decimal("0"),
    )
    db.add_all([housing, bank, fund])
    db.flush()
    loan = LoanApplication(
        organization_id=org.id,
        housing_application_id=housing.id,
        citizen_profile_id=profile.id,
        bank_partner_id=None,
        reference="LN-COM-1",
        status="submitted",
        requested_principal_gnf=Decimal("150000000"),
        requested_term_months=240,
        annual_rate_percent=Decimal("6.5000"),
        down_payment_gnf=Decimal("15000000"),
    )
    db.add(loan)
    db.flush()
    agreement = LoanAgreement(
        organization_id=org.id,
        loan_application_id=loan.id,
        reference="AG-COM-1",
        status="proposed",
        principal_gnf=Decimal("135000000"),
        annual_rate_percent=Decimal("6.5000"),
        term_months=240,
        monthly_payment_gnf=Decimal("1000000"),
        dual_control_requested_by=users["finance_officer"].id,
    )
    db.add(agreement)
    db.commit()
    ids = {
        "loan_id": str(loan.id),
        "agreement_id": str(agreement.id),
        "bank_id": str(bank.id),
        "fund_id": str(fund.id),
        "director_id": str(users["director"].id),
        "finance_id": str(users["finance_officer"].id),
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


def test_commission_offer_disbursement_flow(client: TestClient) -> None:
    ids = client.test_ids  # type: ignore[attr-defined]
    fin = _login(client, "f@test.local")
    director = _login(client, "d@test.local")
    citizen = _login(client, "c@test.local")

    # Commission session
    r = client.post(
        "/api/v1/commission/sessions",
        headers=fin,
        json={
            "title": "Commission financement décembre",
            "scheduled_on": str(date.today()),
            "location": "Conakry",
            "agenda_notes": "Dossiers prêts",
        },
    )
    assert r.status_code == 201, r.text
    session_id = r.json()["id"]

    r = client.post(f"/api/v1/commission/sessions/{session_id}/convene", headers=fin)
    assert r.status_code == 200

    r = client.post(
        f"/api/v1/commission/sessions/{session_id}/participants",
        headers=fin,
        json={"user_id": ids["director_id"], "role_label": "président"},
    )
    assert r.status_code == 201

    r = client.post(
        f"/api/v1/commission/sessions/{session_id}/agenda",
        headers=fin,
        json={"loan_application_id": ids["loan_id"], "sort_order": 1, "summary": "Dossier test"},
    )
    assert r.status_code == 201, r.text
    agenda_id = r.json()["id"]

    r = client.post(
        f"/api/v1/commission/sessions/{session_id}/decisions",
        headers=director,
        json={
            "agenda_item_id": agenda_id,
            "decision": "approve",
            "rationale": "Capacité de remboursement compatible (hypothèse configurable)",
        },
    )
    assert r.status_code == 201, r.text
    assert r.json()["decision"] == "approve"

    r = client.put(
        f"/api/v1/commission/sessions/{session_id}/minutes",
        headers=director,
        json={
            "minutes_text": "PV synthétique — décisions humaines enregistrées.",
            "validate_minutes": True,
        },
    )
    assert r.status_code == 200
    assert r.json()["status"] == "closed"

    # Offer
    r = client.post(
        "/api/v1/commission/offers",
        headers=fin,
        json={
            "loan_application_id": ids["loan_id"],
            "principal_gnf": "135000000.00",
            "annual_rate_percent": "6.5000",
            "term_months": 240,
            "down_payment_gnf": "15000000.00",
            "conditions_text": "Hypothèse produit — validation institutionnelle requise",
            "valid_until": str(date.today() + timedelta(days=30)),
        },
    )
    assert r.status_code == 201, r.text
    offer = r.json()
    assert offer["status"] == "proposed"
    assert Decimal(offer["monthly_payment_gnf"]) > 0

    r = client.post(
        f"/api/v1/commission/offers/{offer['id']}/respond",
        headers=citizen,
        json={"accept": True, "notes": "Acceptation citoyenne"},
    )
    assert r.status_code == 200
    assert r.json()["status"] == "accepted"

    # Disbursement dual control
    r = client.post(
        "/api/v1/commission/disbursements",
        headers=fin,
        json={
            "loan_agreement_id": ids["agreement_id"],
            "amount_gnf": "50000000.00",
            "tranche_number": 1,
            "prerequisites_met": True,
            "prerequisites_notes": "Pièces reçues",
        },
    )
    assert r.status_code == 201, r.text
    disb_id = r.json()["id"]

    # Same user cannot authorize
    r = client.post(f"/api/v1/commission/disbursements/{disb_id}/authorize", headers=fin)
    assert r.status_code == 409

    r = client.post(f"/api/v1/commission/disbursements/{disb_id}/authorize", headers=director)
    assert r.status_code == 200
    assert r.json()["status"] == "authorized"

    r = client.post(f"/api/v1/commission/disbursements/{disb_id}/execute", headers=fin)
    assert r.status_code == 200
    assert r.json()["status"] == "executed"

    # Guarantee reserve + release
    r = client.post(
        "/api/v1/lending/guarantees/reserve",
        headers=fin,
        json={
            "loan_application_id": ids["loan_id"],
            "guarantee_fund_id": ids["fund_id"],
            "amount_gnf": "20000000.00",
        },
    )
    assert r.status_code == 200, r.text
    commitment_id = r.json()["commitment_id"]

    r = client.post(
        f"/api/v1/commission/guarantees/{commitment_id}/release",
        headers=fin,
        json={"reason": "Mainlevée après remboursement partiel (hypothèse)"},
    )
    assert r.status_code == 200
    assert r.json()["status"] == "released"

    # Partner exchange simulated
    r = client.post(
        "/api/v1/commission/partner-exchanges",
        headers=fin,
        json={
            "bank_partner_id": ids["bank_id"],
            "loan_application_id": ids["loan_id"],
            "subject": "Transmission dossier — canal simulé",
            "body": "Adaptateur non qualifié production",
        },
    )
    assert r.status_code == 201
    assert r.json()["channel"] == "simulated"
