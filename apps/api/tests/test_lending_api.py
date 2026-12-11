from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

from app.core.security import hash_password
from app.db.session import Base, get_db
from app.main import create_app
from app.models.citizen import CitizenProfile, HousingApplication
from app.models.lending import BankPartner, GuaranteeFund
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
        for code in ("citizen", "finance_officer", "bank_partner")
    }
    db.add_all(roles.values())
    db.flush()
    users = {}
    for email, space in [
        ("c@test.local", "citizen"),
        ("f@test.local", "finance_officer"),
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
        reference="HL-TEST-1",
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
    db.commit()
    ids = {
        "housing_id": str(housing.id),
        "bank_id": str(bank.id),
        "fund_id": str(fund.id),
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


def test_loan_agreement_schedule_and_guarantee_ceiling(client: TestClient) -> None:
    ids = client.test_ids  # type: ignore[attr-defined]
    c_headers = _login(client, "c@test.local")
    loan = client.post(
        "/api/v1/lending/loans",
        headers=c_headers,
        json={
            "housing_application_id": ids["housing_id"],
            "requested_principal_gnf": "200000000",
            "requested_term_months": 12,
            "annual_rate_percent": "6.0",
            "down_payment_gnf": "20000000",
        },
    )
    assert loan.status_code == 201
    loan_id = loan.json()["id"]

    f_headers = _login(client, "f@test.local")
    agreement = client.post(
        f"/api/v1/lending/loans/{loan_id}/agreement", headers=f_headers
    )
    assert agreement.status_code == 200
    body = agreement.json()
    assert len(body["schedule"]) == 12
    assert body["schedule"][-1]["remaining_balance_gnf"] == "0.00"
    principal_sum = sum(Decimal(x["principal_component_gnf"]) for x in body["schedule"])
    assert principal_sum == Decimal(body["principal_gnf"])

    transfer = client.post(
        f"/api/v1/lending/loans/{loan_id}/transfer-bank",
        headers=f_headers,
        json={"bank_partner_id": ids["bank_id"]},
    )
    assert transfer.status_code == 200

    b_headers = _login(client, "b@test.local")
    decision = client.post(
        f"/api/v1/lending/bank/cases/{loan_id}/decision",
        headers=b_headers,
        json={"decision": "approved", "notes": "OK démo"},
    )
    assert decision.status_code == 200
    assert decision.json()["status"] == "bank_approved"

    ok = client.post(
        "/api/v1/lending/guarantees/reserve",
        headers=f_headers,
        json={
            "loan_application_id": loan_id,
            "guarantee_fund_id": ids["fund_id"],
            "amount_gnf": "100000000",
        },
    )
    assert ok.status_code == 200

    overflow = client.post(
        "/api/v1/lending/guarantees/reserve",
        headers=f_headers,
        json={
            "loan_application_id": loan_id,
            "guarantee_fund_id": ids["fund_id"],
            "amount_gnf": "950000000",
        },
    )
    assert overflow.status_code == 409
