from decimal import Decimal

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.finance import FinancingSimulation
from app.models.org import User
from app.schemas.finance import SimulationRequest, SimulationResponse
from app.services.audit import write_audit
from app.services.finance_math import calculate_annuity_payment, money

router = APIRouter(prefix="/finance", tags=["finance"])


@router.post("/simulations", response_model=SimulationResponse)
def create_simulation(
    payload: SimulationRequest,
    persist: bool = True,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> SimulationResponse:
    financed = money(payload.principal_gnf - payload.down_payment_gnf)
    if financed <= 0:
        financed = money(payload.principal_gnf)
        down = money(Decimal("0.00"))
    else:
        down = money(payload.down_payment_gnf)

    monthly, interest, total = calculate_annuity_payment(
        financed, payload.annual_rate_percent, payload.term_months
    )

    simulation_id = None
    created_at = None
    if persist:
        row = FinancingSimulation(
            organization_id=user.organization_id,
            application_id=payload.application_id,
            created_by_user_id=user.id,
            principal_gnf=money(payload.principal_gnf),
            annual_rate_percent=payload.annual_rate_percent,
            term_months=payload.term_months,
            down_payment_gnf=down,
            monthly_payment_gnf=monthly,
            total_interest_gnf=interest,
            total_repayment_gnf=total,
            currency="GNF",
            assumptions="annuité constante; taux nominal annuel / 12; arrondi HALF_UP 2 décimales",
        )
        db.add(row)
        write_audit(
            db,
            action="finance.simulation.create",
            entity_type="financing_simulation",
            entity_id=row.id,
            organization_id=user.organization_id,
            actor_user_id=user.id,
        )
        db.commit()
        db.refresh(row)
        simulation_id = row.id
        created_at = row.created_at

    return SimulationResponse(
        id=simulation_id,
        principal_gnf=money(payload.principal_gnf),
        annual_rate_percent=payload.annual_rate_percent,
        term_months=payload.term_months,
        down_payment_gnf=down,
        financed_amount_gnf=financed,
        monthly_payment_gnf=monthly,
        total_interest_gnf=interest,
        total_repayment_gnf=total,
        currency="GNF",
        created_at=created_at,
    )


@router.get("/simulations/mine", response_model=list[SimulationResponse])
def list_my_simulations(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[SimulationResponse]:
    rows = (
        db.query(FinancingSimulation)
        .filter(
            FinancingSimulation.organization_id == user.organization_id,
            FinancingSimulation.created_by_user_id == user.id,
        )
        .order_by(FinancingSimulation.created_at.desc())
        .limit(50)
        .all()
    )
    return [
        SimulationResponse(
            id=r.id,
            principal_gnf=r.principal_gnf,
            annual_rate_percent=r.annual_rate_percent,
            term_months=r.term_months,
            down_payment_gnf=r.down_payment_gnf,
            financed_amount_gnf=money(r.principal_gnf - r.down_payment_gnf),
            monthly_payment_gnf=r.monthly_payment_gnf,
            total_interest_gnf=r.total_interest_gnf,
            total_repayment_gnf=r.total_repayment_gnf,
            currency=r.currency,
            created_at=r.created_at,
        )
        for r in rows
    ]
