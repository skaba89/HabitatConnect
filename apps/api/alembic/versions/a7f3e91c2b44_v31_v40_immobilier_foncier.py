"""v31_v40_immobilier_foncier

Revision ID: a7f3e91c2b44
Revises: 4b2c1a0d9e77
Create Date: 2026-12-11
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy import text

revision: str = "a7f3e91c2b44"
down_revision: Union[str, Sequence[str], None] = "4b2c1a0d9e77"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

NEW_TENANT_TABLES = [
    "housing_programs",
    "land_parcels",
    "housing_units",
    "unit_attributions",
    "land_registry_records",
]


def upgrade() -> None:
    op.create_table(
        "housing_programs",
        sa.Column("code", sa.String(length=64), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("commune", sa.String(length=128), nullable=False),
        sa.Column("region", sa.String(length=128), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("planned_units", sa.Integer(), nullable=False),
        sa.Column("promoter_name", sa.String(length=255), nullable=True),
        sa.Column("currency", sa.String(length=3), nullable=False),
        sa.Column("id", sa.UUID(), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("organization_id", sa.UUID(), nullable=False),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("organization_id", "code", name="uq_housing_programs_org_code"),
    )
    op.create_index(
        op.f("ix_housing_programs_organization_id"),
        "housing_programs",
        ["organization_id"],
        unique=False,
    )

    op.create_table(
        "land_parcels",
        sa.Column("housing_program_id", sa.UUID(), nullable=False),
        sa.Column("cadastral_ref", sa.String(length=64), nullable=False),
        sa.Column("commune", sa.String(length=128), nullable=False),
        sa.Column("quartier", sa.String(length=128), nullable=True),
        sa.Column("area_m2", sa.Numeric(precision=14, scale=2), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("title_number", sa.String(length=128), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("id", sa.UUID(), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("organization_id", sa.UUID(), nullable=False),
        sa.ForeignKeyConstraint(
            ["housing_program_id"], ["housing_programs.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "organization_id", "cadastral_ref", name="uq_land_parcels_org_cadastral"
        ),
    )
    op.create_index(
        op.f("ix_land_parcels_housing_program_id"),
        "land_parcels",
        ["housing_program_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_land_parcels_organization_id"),
        "land_parcels",
        ["organization_id"],
        unique=False,
    )

    op.create_table(
        "housing_units",
        sa.Column("housing_program_id", sa.UUID(), nullable=False),
        sa.Column("land_parcel_id", sa.UUID(), nullable=True),
        sa.Column("code", sa.String(length=64), nullable=False),
        sa.Column("typology", sa.String(length=32), nullable=False),
        sa.Column("surface_m2", sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column("price_gnf", sa.Numeric(precision=18, scale=2), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("building_block", sa.String(length=64), nullable=True),
        sa.Column("floor_number", sa.Integer(), nullable=True),
        sa.Column("currency", sa.String(length=3), nullable=False),
        sa.Column("id", sa.UUID(), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("organization_id", sa.UUID(), nullable=False),
        sa.ForeignKeyConstraint(
            ["housing_program_id"], ["housing_programs.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["land_parcel_id"], ["land_parcels.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("organization_id", "code", name="uq_housing_units_org_code"),
    )
    op.create_index(
        op.f("ix_housing_units_housing_program_id"),
        "housing_units",
        ["housing_program_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_housing_units_land_parcel_id"),
        "housing_units",
        ["land_parcel_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_housing_units_organization_id"),
        "housing_units",
        ["organization_id"],
        unique=False,
    )

    op.create_table(
        "unit_attributions",
        sa.Column("housing_unit_id", sa.UUID(), nullable=False),
        sa.Column("citizen_profile_id", sa.UUID(), nullable=False),
        sa.Column("housing_application_id", sa.UUID(), nullable=True),
        sa.Column("reference", sa.String(length=32), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("proposed_by_user_id", sa.UUID(), nullable=True),
        sa.Column("decided_by_user_id", sa.UUID(), nullable=True),
        sa.Column("proposed_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("decided_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("decision_notes", sa.Text(), nullable=True),
        sa.Column("proposal_notes", sa.Text(), nullable=True),
        sa.Column("id", sa.UUID(), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("organization_id", sa.UUID(), nullable=False),
        sa.ForeignKeyConstraint(
            ["citizen_profile_id"], ["citizen_profiles.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["decided_by_user_id"], ["users.id"], ondelete="SET NULL"
        ),
        sa.ForeignKeyConstraint(
            ["housing_application_id"], ["housing_applications.id"], ondelete="SET NULL"
        ),
        sa.ForeignKeyConstraint(
            ["housing_unit_id"], ["housing_units.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(
            ["proposed_by_user_id"], ["users.id"], ondelete="SET NULL"
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "organization_id", "reference", name="uq_unit_attributions_org_ref"
        ),
    )
    op.create_index(
        op.f("ix_unit_attributions_citizen_profile_id"),
        "unit_attributions",
        ["citizen_profile_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_unit_attributions_housing_application_id"),
        "unit_attributions",
        ["housing_application_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_unit_attributions_housing_unit_id"),
        "unit_attributions",
        ["housing_unit_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_unit_attributions_organization_id"),
        "unit_attributions",
        ["organization_id"],
        unique=False,
    )

    op.create_table(
        "land_registry_records",
        sa.Column("land_parcel_id", sa.UUID(), nullable=False),
        sa.Column("record_type", sa.String(length=64), nullable=False),
        sa.Column("reference", sa.String(length=64), nullable=False),
        sa.Column("holder_name", sa.String(length=255), nullable=False),
        sa.Column("recorded_on", sa.Date(), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("id", sa.UUID(), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("organization_id", sa.UUID(), nullable=False),
        sa.ForeignKeyConstraint(["land_parcel_id"], ["land_parcels.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("organization_id", "reference", name="uq_land_registry_org_ref"),
    )
    op.create_index(
        op.f("ix_land_registry_records_land_parcel_id"),
        "land_registry_records",
        ["land_parcel_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_land_registry_records_organization_id"),
        "land_registry_records",
        ["organization_id"],
        unique=False,
    )

    # RLS org isolation (same pattern as V07)
    conn = op.get_bind()
    for table in NEW_TENANT_TABLES:
        conn.execute(text(f'ALTER TABLE "{table}" ENABLE ROW LEVEL SECURITY'))
        conn.execute(text(f'ALTER TABLE "{table}" FORCE ROW LEVEL SECURITY'))
        policy = f"{table}_org_isolation"
        conn.execute(text(f'DROP POLICY IF EXISTS "{policy}" ON "{table}"'))
        conn.execute(
            text(
                f"""
                CREATE POLICY "{policy}" ON "{table}"
                FOR ALL
                USING (
                    organization_id::text = current_setting('app.current_org_id', true)
                )
                WITH CHECK (
                    organization_id::text = current_setting('app.current_org_id', true)
                )
                """
            )
        )

    conn.execute(
        text(
            "GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO habitalink_app"
        )
    )


def downgrade() -> None:
    conn = op.get_bind()
    for table in reversed(NEW_TENANT_TABLES):
        policy = f"{table}_org_isolation"
        conn.execute(text(f'DROP POLICY IF EXISTS "{policy}" ON "{table}"'))
        conn.execute(text(f'ALTER TABLE "{table}" NO FORCE ROW LEVEL SECURITY'))
        conn.execute(text(f'ALTER TABLE "{table}" DISABLE ROW LEVEL SECURITY'))

    op.drop_index(
        op.f("ix_land_registry_records_organization_id"), table_name="land_registry_records"
    )
    op.drop_index(
        op.f("ix_land_registry_records_land_parcel_id"), table_name="land_registry_records"
    )
    op.drop_table("land_registry_records")

    op.drop_index(op.f("ix_unit_attributions_organization_id"), table_name="unit_attributions")
    op.drop_index(op.f("ix_unit_attributions_housing_unit_id"), table_name="unit_attributions")
    op.drop_index(
        op.f("ix_unit_attributions_housing_application_id"), table_name="unit_attributions"
    )
    op.drop_index(
        op.f("ix_unit_attributions_citizen_profile_id"), table_name="unit_attributions"
    )
    op.drop_table("unit_attributions")

    op.drop_index(op.f("ix_housing_units_organization_id"), table_name="housing_units")
    op.drop_index(op.f("ix_housing_units_land_parcel_id"), table_name="housing_units")
    op.drop_index(op.f("ix_housing_units_housing_program_id"), table_name="housing_units")
    op.drop_table("housing_units")

    op.drop_index(op.f("ix_land_parcels_organization_id"), table_name="land_parcels")
    op.drop_index(op.f("ix_land_parcels_housing_program_id"), table_name="land_parcels")
    op.drop_table("land_parcels")

    op.drop_index(op.f("ix_housing_programs_organization_id"), table_name="housing_programs")
    op.drop_table("housing_programs")
