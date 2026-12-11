"""Seed organisation de démonstration — données synthétiques uniquement."""

from __future__ import annotations

import json

from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.db.session import Base, SessionLocal, engine
from app.models import Organization, Role, User, UserRole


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

    db.commit()
    if owns_session:
        db.close()


if __name__ == "__main__":
    seed()
    print("Seed OK — org AGUIFIL-DEMO, mot de passe démo: HabitaLink!2026")
