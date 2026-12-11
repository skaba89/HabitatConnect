"""Seed organisation de démonstration — données synthétiques uniquement."""

from __future__ import annotations

import json
from datetime import UTC, date, datetime
from decimal import Decimal

from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.db.session import Base, SessionLocal, engine
from app.models import (
    BankPartner,
    EligibilityRuleSet,
    GuaranteeFund,
    HousingProgram,
    HousingUnit,
    LandParcel,
    LandRegistryRecord,
    Organization,
    Role,
    SubsidyProgram,
    User,
    UserRole,
)


DEFAULT_ROLES = [
    ("citizen", "Citoyen", ["applications:own", "profile:own", "finance:simulate"]),
    ("instructor", "Agent instructeur", ["applications:inbox", "applications:instruct", "citizens:read"]),
    ("bank_partner", "Banque partenaire", ["finance:partner_view"]),
    ("promoter", "Promoteur", ["programs:read"]),
    ("land_officer", "Agent foncier", ["land:read", "land:write"]),
    ("finance_officer", "Agent finance", ["finance:read", "finance:write", "collections:write"]),
    ("director", "Direction", ["dashboard:read", "audit:read"]),
    ("admin", "Administrateur", ["*"]),
]


def seed(db: Session | None = None) -> None:
    owns_session = db is None
    if owns_session:
        Base.metadata.create_all(bind=engine)
        db = SessionLocal()
    assert db is not None

    org = db.query(Organization).filter(Organization.code == "AGUIFIL-DEMO").first()
    if not org:
        org = Organization(
            code="AGUIFIL-DEMO",
            name="Organisation de démonstration HabitaLink (synthétique)",
            kind="housing_agency",
            country_code="GN",
            settings_json=json.dumps(
                {
                    "currency": "GNF",
                    "disclaimer": "Données synthétiques — non institutionnelles",
                    "theme": {
                        "primary": "#102B29",
                        "accent": "#24775A",
                        "gold": "#D8BB79",
                    },
                }
            ),
        )
        db.add(org)
        db.flush()

    role_map: dict[str, Role] = {}
    for code, name, perms in DEFAULT_ROLES:
        role = (
            db.query(Role)
            .filter(Role.organization_id == org.id, Role.code == code)
            .first()
        )
        if not role:
            role = Role(
                organization_id=org.id,
                code=code,
                name=name,
                permissions=json.dumps(perms),
            )
            db.add(role)
            db.flush()
        role_map[code] = role

    demo_users = [
        ("Citoyen Démo", "+224620000001", "citoyen@demo.habitalink.local", "citizen", "citizen"),
        ("Instructeur Démo", "+224620000002", "instructeur@demo.habitalink.local", "instructor", "instructor"),
        ("Finance Démo", "+224620000003", "finance@demo.habitalink.local", "finance_officer", "finance_officer"),
        ("Direction Démo", "+224620000004", "direction@demo.habitalink.local", "director", "director"),
        ("Admin Démo", "+224620000005", "admin@demo.habitalink.local", "admin", "admin"),
        ("Banque Démo", "+224620000006", "banque@demo.habitalink.local", "bank_partner", "bank_partner"),
        ("Promoteur Démo", "+224620000007", "promoteur@demo.habitalink.local", "promoter", "promoter"),
        ("Foncier Démo", "+224620000008", "foncier@demo.habitalink.local", "land_officer", "land_officer"),
    ]

    for full_name, phone, email, space, role_code in demo_users:
        user = db.query(User).filter(User.organization_id == org.id, User.email == email).first()
        if not user:
            user = User(
                organization_id=org.id,
                full_name=full_name,
                phone=phone,
                email=email,
                password_hash=hash_password("HabitaLink!2026"),
                space=space,
                is_superadmin=(space == "admin"),
            )
            db.add(user)
            db.flush()
            db.add(UserRole(user_id=user.id, role_id=role_map[role_code].id))
            if space == "citizen":
                from app.models.citizen import CitizenProfile

                db.add(
                    CitizenProfile(
                        organization_id=org.id,
                        user_id=user.id,
                        nationality="GN",
                        employment_sector="public",
                        household_size=4,
                        kyc_status="verified_synthetic",
                        monthly_income_gnf=4500000,
                    )
                )

    ruleset = (
        db.query(EligibilityRuleSet)
        .filter(
            EligibilityRuleSet.organization_id == org.id,
            EligibilityRuleSet.code == "logement_social_v1",
            EligibilityRuleSet.version == 1,
        )
        .first()
    )
    if not ruleset:
        # Hypothèses métier — à valider institutionnellement (pas des procédures AGUIFIL officielles)
        demo_rules = [
            {
                "code": "NAT_GN",
                "type": "nationality_equals",
                "value": "GN",
                "message": "Nationalité guinéenne requise (hypothèse / fait public cité)",
            },
            {
                "code": "KYC_OK",
                "type": "kyc_status_in",
                "values": ["verified", "verified_synthetic"],
                "message": "KYC vérifié requis",
            },
            {
                "code": "INCOME_MIN",
                "type": "min_income_gnf",
                "value": "1500000",
                "message": "Revenu mensuel minimum indicatif (hypothèse métier)",
            },
            {
                "code": "SUBMITTED",
                "type": "application_submitted",
                "message": "Demande soumise",
            },
            {
                "code": "REGION",
                "type": "required_field",
                "field": "desired_region",
                "message": "Région souhaitée renseignée",
            },
        ]
        db.add(
            EligibilityRuleSet(
                organization_id=org.id,
                code="logement_social_v1",
                name="Éligibilité logement social (démo)",
                description=(
                    "Jeu de règles synthétique pour démonstration. "
                    "Ne constitue pas une procédure officielle AGUIFIL."
                ),
                version=1,
                is_active=True,
                rules_json=json.dumps(demo_rules, ensure_ascii=False),
                published_at=datetime.now(UTC),
            )
        )

    if not db.query(BankPartner).filter(BankPartner.organization_id == org.id).first():
        db.add_all(
            [
                BankPartner(
                    organization_id=org.id,
                    code="BCRG-DEMO",
                    name="Banque partenaire démo (synthétique)",
                    contact_email="banque@demo.habitalink.local",
                ),
                BankPartner(
                    organization_id=org.id,
                    code="UBA-DEMO",
                    name="UBA Guinée (données synthétiques)",
                    contact_email="uba.demo@habitalink.local",
                ),
            ]
        )

    if not db.query(GuaranteeFund).filter(GuaranteeFund.organization_id == org.id).first():
        db.add(
            GuaranteeFund(
                organization_id=org.id,
                code="FGF-LOGEMENT",
                name="Fonds de garantie logement (démo)",
                ceiling_gnf=Decimal("50000000000.00"),
                committed_gnf=Decimal("0.00"),
            )
        )

    if not db.query(SubsidyProgram).filter(SubsidyProgram.organization_id == org.id).first():
        db.add(
            SubsidyProgram(
                organization_id=org.id,
                code="AIDE-ACCESSION",
                name="Aide à l'accession (démo)",
                envelope_gnf=Decimal("10000000000.00"),
                consumed_gnf=Decimal("0.00"),
                criteria_json=json.dumps(
                    {"note": "Critères hypothétiques — validation institutionnelle requise"}
                ),
            )
        )

    # --- Immobilier / foncier (données synthétiques uniquement) ---
    program = (
        db.query(HousingProgram)
        .filter(
            HousingProgram.organization_id == org.id,
            HousingProgram.code == "SONFONIA-DEMO",
        )
        .first()
    )
    if not program:
        program = HousingProgram(
            organization_id=org.id,
            code="SONFONIA-DEMO",
            name="Programme Sonfonia Lac (synthétique)",
            description=(
                "Opération de démonstration HabitaLink — données fictives. "
                "Ne représente pas un programme institutionnel réel."
            ),
            commune="Ratoma",
            region="Conakry",
            status="active",
            planned_units=24,
            promoter_name="Promoteur Démo HabitaLink",
        )
        db.add(program)
        db.flush()

        parcel_a = LandParcel(
            organization_id=org.id,
            housing_program_id=program.id,
            cadastral_ref="GN-CKY-RAT-DEMO-001",
            commune="Ratoma",
            quartier="Sonfonia Lac",
            area_m2=Decimal("12500.00"),
            status="secured",
            title_number="TF-DEMO-2026-001",
            notes="Parcelle synthétique — usage démonstration uniquement",
        )
        parcel_b = LandParcel(
            organization_id=org.id,
            housing_program_id=program.id,
            cadastral_ref="GN-CKY-RAT-DEMO-002",
            commune="Ratoma",
            quartier="Sonfonia Lac",
            area_m2=Decimal("8400.50"),
            status="identified",
            notes="Lot secondaire synthétique",
        )
        db.add_all([parcel_a, parcel_b])
        db.flush()

        units = [
            HousingUnit(
                organization_id=org.id,
                housing_program_id=program.id,
                land_parcel_id=parcel_a.id,
                code="SF-A-T2-01",
                typology="T2",
                surface_m2=Decimal("58.00"),
                price_gnf=Decimal("185000000.00"),
                status="available",
                building_block="A",
                floor_number=1,
            ),
            HousingUnit(
                organization_id=org.id,
                housing_program_id=program.id,
                land_parcel_id=parcel_a.id,
                code="SF-A-T3-02",
                typology="T3",
                surface_m2=Decimal("78.50"),
                price_gnf=Decimal("245000000.00"),
                status="available",
                building_block="A",
                floor_number=2,
            ),
            HousingUnit(
                organization_id=org.id,
                housing_program_id=program.id,
                land_parcel_id=parcel_b.id,
                code="SF-B-T4-01",
                typology="T4",
                surface_m2=Decimal("95.00"),
                price_gnf=Decimal("320000000.00"),
                status="draft",
                building_block="B",
                floor_number=0,
            ),
        ]
        db.add_all(units)
        db.add(
            LandRegistryRecord(
                organization_id=org.id,
                land_parcel_id=parcel_a.id,
                record_type="title",
                reference="REG-DEMO-TF-001",
                holder_name="Organisation de démonstration HabitaLink",
                recorded_on=date(2025, 6, 15),
                status="active",
                notes="Titre synthétique — non opposable",
            )
        )

    db.commit()
    if owns_session:
        db.close()


if __name__ == "__main__":
    seed()
    print("Seed OK — org AGUIFIL-DEMO, mot de passe démo: HabitaLink!2026")

