"""V41–V50 — paiements, DPD, dossiers recouvrement, isolation org, audit."""

from datetime import date, timedelta
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

from app.core.security import hash_password
from app.db.session import Base, get_db
from app.main import create_app
from app.models.audit import AuditLog
from app.models.citizen import CitizenProfile, HousingApplication
from app.models.lending import InstallmentSchedule, LoanAgreement, LoanApplication
from app.models.org import Organization, Role, User, UserRole
from app.services.finance.amortization import build_amortization_schedule
from app.services.finance_math import money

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

    def _user(org, email, space):
        role = Role(organization_id=org.id, code=space, name=space, permissions="[]")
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

    finance_a = _user(org_a, "f@test.local", "finance_officer")
    director_a = _user(org_a, "d@test.local", "director")
    finance_b = _user(org_b, "fb@test.local", "finance_officer")
    citizen_a = _user(org_a, "c@test.local", "citizen")

    profile = CitizenProfile(
        organization_id=org_a.id,
        user_id=citizen_a.id,
        nationality="GN",
        household_size=2,
        kyc_status="verified",
        monthly_income_gnf=Decimal("5000000"),
    )
    db.add(profile)
    db.flush()
    housing = HousingApplication(
        organization_id=org_a.id,
        citizen_profile_id=profile.id,
        reference="HL-COL-1",
        status="submitted",
        is_submitted=True,
        desired_region="Conakry",
        requested_amount_gnf=Decimal("100000000"),
    )
    db.add(housing)
    db.flush()
    loan = LoanApplication(
        organization_id=org_a.id,
        housing_application_id=housing.id,
        citizen_profile_id=profile.id,
        reference="LN-COL-1",
        status="agreement_proposed",
        requested_principal_gnf=Decimal("100000000.00"),
        requested_term_months=6,
        annual_rate_percent=Decimal("6.0000"),
        down_payment_gnf=Decimal("0.00"),
    )
    db.add(loan)
    db.flush()

    start = date.today() - timedelta(days=90)
    lines = build_amortization_schedule(
        principal=money(Decimal("100000000.00")),
        annual_rate_percent=Decimal("6.0000"),
        term_months=6,
        start_date=start,
    )
    agreement = LoanAgreement(
        organization_id=org_a.id,
        loan_application_id=loan.id,
        reference="AG-COL-1",
        status="active",
        principal_gnf=money(Decimal("100000000.00")),
        annual_rate_percent=Decimal("6.0000"),
        term_months=6,
        monthly_payment_gnf=lines[0].payment_gnf,
    )
    db.add(agreement)
    db.flush()
    for line in lines:
        db.add(
            InstallmentSchedule(
                organization_id=org_a.id,
                loan_agreement_id=agreement.id,
                installment_number=line.installment_number,
                due_date=line.due_date,
                principal_component_gnf=line.principal_component_gnf,
                interest_component_gnf=line.interest_component_gnf,
                payment_gnf=line.payment_gnf,
                remaining_balance_gnf=line.remaining_balance_gnf,
                paid_principal_gnf=Decimal("0.00"),
                paid_interest_gnf=Decimal("0.00"),
                status="overdue" if line.due_date < date.today() else "planned",
            )
        )

    # Org B agreement (isolation target — should not be visible from A paths that filter org)
    profile_b_user = _user(org_b, "cb@test.local", "citizen")
    profile_b = CitizenProfile(
        organization_id=org_b.id,
        user_id=profile_b_user.id,
        nationality="GN",
        household_size=1,
        kyc_status="verified",
        monthly_income_gnf=Decimal("3000000"),
    )
    db.add(profile_b)
    db.flush()
    housing_b = HousingApplication(
        organization_id=org_b.id,
        citizen_profile_id=profile_b.id,
        reference="HL-COL-B",
        status="submitted",
        is_submitted=True,
        desired_region="Kindia",
        requested_amount_gnf=Decimal("50000000"),
    )
    db.add(housing_b)
    db.flush()
    loan_b = LoanApplication(
        organization_id=org_b.id,
        housing_application_id=housing_b.id,
        citizen_profile_id=profile_b.id,
        reference="LN-COL-B",
        status="agreement_proposed",
        requested_principal_gnf=Decimal("50000000.00"),
        requested_term_months=6,
        annual_rate_percent=Decimal("6.0000"),
        down_payment_gnf=Decimal("0.00"),
    )
    db.add(loan_b)
    db.flush()
    agreement_b = LoanAgreement(
        organization_id=org_b.id,
        loan_application_id=loan_b.id,
        reference="AG-COL-B",
        status="active",
        principal_gnf=money(Decimal("50000000.00")),
        annual_rate_percent=Decimal("6.0000"),
        term_months=6,
        monthly_payment_gnf=Decimal("1000000.00"),
    )
    db.add(agreement_b)
    db.commit()

    ids = {
        "agreement_a": str(agreement.id),
        "agreement_b": str(agreement_b.id),
        "finance_a": str(finance_a.id),
        "director_a": str(director_a.id),
        "finance_b": str(finance_b.id),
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
        c.TestingSession = TestingSession  # type: ignore[attr-defined]
        yield c
    Base.metadata.drop_all(bind=engine)


def _login(client: TestClient, email: str, org: str = "AGUIFIL-DEMO") -> dict:
    r = client.post(
        "/api/v1/auth/login",
        json={"identifier": email, "password": "Password!123", "organization_code": org},
    )
    assert r.status_code == 200
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def test_arrears_dpd_payment_allocation_case_audit(client: TestClient) -> None:
    ids = client.test_ids  # type: ignore[attr-defined]
    headers = _login(client, "f@test.local")

    arrears = client.get(
        f"/api/v1/collections/agreements/{ids['agreement_a']}/arrears",
        headers=headers,
    )
    assert arrears.status_code == 200
    body = arrears.json()
    assert body["dpd"] > 0
    assert Decimal(body["arrears_total_gnf"]) > 0
    assert body["overdue_count"] >= 1

    # Partial payment — interest-first on oldest installment
    first_due_total = Decimal(body["lines"][0]["outstanding_total_gnf"])
    pay_amount = money(first_due_total / Decimal("2"))
    payment = client.post(
        "/api/v1/collections/payments",
        headers=headers,
        json={
            "loan_agreement_id": ids["agreement_a"],
            "amount_gnf": str(pay_amount),
            "payment_date": date.today().isoformat(),
            "channel": "cash",
            "external_reference": "PAY-TEST-001",
            "allocate": True,
        },
    )
    assert payment.status_code == 201, payment.text
    pay_body = payment.json()
    assert Decimal(pay_body["amount_gnf"]) == pay_amount
    assert Decimal(pay_body["unallocated_gnf"]) == Decimal("0.00")
    assert len(pay_body["allocations"]) >= 1
    alloc = pay_body["allocations"][0]
    # Interest before principal
    assert Decimal(alloc["interest_allocated_gnf"]) >= Decimal("0.00")
    assert (
        Decimal(alloc["interest_allocated_gnf"]) + Decimal(alloc["principal_allocated_gnf"])
        == pay_amount
    )

    case = client.post(
        "/api/v1/collections/cases",
        headers=headers,
        json={"loan_agreement_id": ids["agreement_a"], "notes": "Ouverture test"},
    )
    assert case.status_code == 201, case.text
    case_id = case.json()["id"]
    assert case.json()["dpd"] > 0

    action = client.post(
        f"/api/v1/collections/cases/{case_id}/actions",
        headers=headers,
        json={
            "action_type": "reminder_logged",
            "details": "Appel journalisé — pas de spam",
        },
    )
    assert action.status_code == 201
    assert action.json()["action_type"] == "reminder_logged"

    # Sensitive decision — write-off requires director
    forbidden = client.patch(
        f"/api/v1/collections/cases/{case_id}/status",
        headers=headers,
        json={"status": "written_off", "notes": "tentative agent"},
    )
    assert forbidden.status_code == 403

    d_headers = _login(client, "d@test.local")
    written = client.patch(
        f"/api/v1/collections/cases/{case_id}/status",
        headers=d_headers,
        json={"status": "written_off", "notes": "Décision direction (test)"},
    )
    assert written.status_code == 200
    assert written.json()["status"] == "written_off"

    # Audit trail present
    session = client.TestingSession()  # type: ignore[attr-defined]
    try:
        actions = (
            session.query(AuditLog)
            .filter(AuditLog.action.in_(
                [
                    "collections.payment.record",
                    "collections.case.open",
                    "collections.action.reminder_logged",
                    "collections.case.status_change",
                ]
            ))
            .all()
        )
        assert len(actions) >= 4
    finally:
        session.close()


def test_org_isolation_on_arrears_and_cases(client: TestClient) -> None:
    ids = client.test_ids  # type: ignore[attr-defined]
    headers_a = _login(client, "f@test.local")
    headers_b = _login(client, "fb@test.local", org="OTHER-ORG")

    # A cannot see B agreement
    missing = client.get(
        f"/api/v1/collections/agreements/{ids['agreement_b']}/arrears",
        headers=headers_a,
    )
    assert missing.status_code == 404

    # B cannot open case on A's agreement
    denied = client.post(
        "/api/v1/collections/cases",
        headers=headers_b,
        json={"loan_agreement_id": ids["agreement_a"]},
    )
    assert denied.status_code == 404

    # B cases list empty (no cases seeded for B)
    listed = client.get("/api/v1/collections/cases", headers=headers_b)
    assert listed.status_code == 200
    assert listed.json() == []


def test_payment_stubs(client: TestClient) -> None:
    ids = client.test_ids  # type: ignore[attr-defined]
    headers = _login(client, "f@test.local")
    mm = client.post(
        "/api/v1/collections/payments/initiate-mobile-money",
        headers=headers,
        json={
            "loan_agreement_id": ids["agreement_a"],
            "amount_gnf": "25000.00",
            "currency": "GNF",
            "payer_phone": "+224620000001",
            "idempotency_key": "stub-key-mm-001",
        },
    )
    assert mm.status_code == 200
    assert mm.json()["live_credentials_used"] is False
    assert mm.json()["status"] == "stub_accepted"

    bt = client.post(
        "/api/v1/collections/payments/initiate-bank-transfer",
        headers=headers,
        json={
            "loan_agreement_id": ids["agreement_a"],
            "amount_gnf": "25000.00",
            "currency": "GNF",
            "payer_account_ref": "ACCT-DEMO",
            "idempotency_key": "stub-key-bt-001",
        },
    )
    assert bt.status_code == 200
    assert bt.json()["live_credentials_used"] is False

    health = client.get("/api/v1/collections/adapters/health", headers=headers)
    assert health.status_code == 200
    assert len(health.json()) == 2
