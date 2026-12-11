import uuid
from decimal import Decimal

from sqlalchemy import ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.session import Base
from app.models.base import OrgScopedMixin, TimestampMixin, UUIDPrimaryKeyMixin


class FinancingSimulation(Base, UUIDPrimaryKeyMixin, TimestampMixin, OrgScopedMixin):
    __tablename__ = "financing_simulations"

    application_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("housing_applications.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    created_by_user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    principal_gnf: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    annual_rate_percent: Mapped[Decimal] = mapped_column(Numeric(8, 4), nullable=False)
    term_months: Mapped[int] = mapped_column(Integer, nullable=False)
    down_payment_gnf: Mapped[Decimal] = mapped_column(
        Numeric(18, 2), nullable=False, default=Decimal("0.00")
    )
    monthly_payment_gnf: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    total_interest_gnf: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    total_repayment_gnf: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="GNF")
    assumptions: Mapped[str | None] = mapped_column(Text)
