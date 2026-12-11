"""API immobilier / foncier — programmes, parcelles, logements, attributions."""

from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.api.deps import require_spaces
from app.db.session import get_db
from app.models.immobilier import (
    HousingProgram,
    HousingUnit,
    LandParcel,
    LandRegistryRecord,
    UnitAttribution,
)
from app.models.org import User
from app.schemas.immobilier import (
    AttributionDecisionRequest,
    AttributionProposeRequest,
    HousingProgramCreate,
    HousingProgramResponse,
    HousingProgramUpdate,
    HousingUnitCreate,
    HousingUnitResponse,
    HousingUnitUpdate,
    LandParcelCreate,
    LandParcelResponse,
    LandParcelUpdate,
    LandRegistryRecordCreate,
    LandRegistryRecordResponse,
    UnitAttributionResponse,
)
from app.services.audit import write_audit
from app.services.finance_math import money
from app.services.immobilier import decide_attribution, propose_attribution

router = APIRouter(prefix="/immobilier", tags=["immobilier"])

PROGRAM_READ = ("promoter", "land_officer", "instructor", "finance_officer", "admin", "director")
PROGRAM_WRITE = ("promoter", "land_officer", "admin", "director")
PARCEL_WRITE = ("land_officer", "promoter", "admin", "director")
UNIT_WRITE = ("promoter", "land_officer", "admin", "director")
ATTRIBUTION_PROPOSE = ("instructor", "promoter", "land_officer", "admin", "director")
ATTRIBUTION_DECIDE = ("director", "admin")
REGISTRY_WRITE = ("land_officer", "admin", "director")


def _program_or_404(db: Session, program_id: UUID, org_id: UUID) -> HousingProgram:
    row = (
        db.query(HousingProgram)
        .filter(
            HousingProgram.id == program_id,
            HousingProgram.organization_id == org_id,
        )
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Programme immobilier introuvable")
    return row


def _parcel_or_404(db: Session, parcel_id: UUID, org_id: UUID) -> LandParcel:
    row = (
        db.query(LandParcel)
        .filter(LandParcel.id == parcel_id, LandParcel.organization_id == org_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Parcelle introuvable")
    return row


def _unit_or_404(db: Session, unit_id: UUID, org_id: UUID) -> HousingUnit:
    row = (
        db.query(HousingUnit)
        .filter(HousingUnit.id == unit_id, HousingUnit.organization_id == org_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Logement introuvable")
    return row


# --- Programs ---


@router.get("/programs", response_model=list[HousingProgramResponse])
def list_programs(
    status: str | None = Query(default=None),
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*PROGRAM_READ)),
) -> list[HousingProgram]:
    q = db.query(HousingProgram).filter(
        HousingProgram.organization_id == user.organization_id
    )
    if status:
        q = q.filter(HousingProgram.status == status)
    return q.order_by(HousingProgram.created_at.desc()).limit(200).all()


@router.post("/programs", response_model=HousingProgramResponse, status_code=201)
def create_program(
    payload: HousingProgramCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*PROGRAM_WRITE)),
) -> HousingProgram:
    exists = (
        db.query(HousingProgram)
        .filter(
            HousingProgram.organization_id == user.organization_id,
            HousingProgram.code == payload.code,
        )
        .first()
    )
    if exists:
        raise HTTPException(status_code=409, detail="Code programme déjà utilisé")

    program = HousingProgram(
        organization_id=user.organization_id,
        code=payload.code,
        name=payload.name,
        description=payload.description,
        commune=payload.commune,
        region=payload.region,
        status=payload.status,
        planned_units=payload.planned_units,
        promoter_name=payload.promoter_name,
    )
    db.add(program)
    write_audit(
        db,
        action="immobilier.program.create",
        entity_type="housing_program",
        entity_id=program.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"code": program.code},
    )
    db.commit()
    db.refresh(program)
    return program


@router.get("/programs/{program_id}", response_model=HousingProgramResponse)
def get_program(
    program_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*PROGRAM_READ)),
) -> HousingProgram:
    return _program_or_404(db, program_id, user.organization_id)


@router.patch("/programs/{program_id}", response_model=HousingProgramResponse)
def update_program(
    program_id: UUID,
    payload: HousingProgramUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*PROGRAM_WRITE)),
) -> HousingProgram:
    program = _program_or_404(db, program_id, user.organization_id)
    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(program, key, value)
    write_audit(
        db,
        action="immobilier.program.update",
        entity_type="housing_program",
        entity_id=program.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details=data,
    )
    db.commit()
    db.refresh(program)
    return program


# --- Parcels ---


@router.get("/parcels", response_model=list[LandParcelResponse])
def list_parcels(
    program_id: UUID | None = Query(default=None),
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*PROGRAM_READ)),
) -> list[LandParcel]:
    q = db.query(LandParcel).filter(LandParcel.organization_id == user.organization_id)
    if program_id:
        q = q.filter(LandParcel.housing_program_id == program_id)
    return q.order_by(LandParcel.cadastral_ref).limit(500).all()


@router.post("/parcels", response_model=LandParcelResponse, status_code=201)
def create_parcel(
    payload: LandParcelCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*PARCEL_WRITE)),
) -> LandParcel:
    _program_or_404(db, payload.housing_program_id, user.organization_id)
    exists = (
        db.query(LandParcel)
        .filter(
            LandParcel.organization_id == user.organization_id,
            LandParcel.cadastral_ref == payload.cadastral_ref,
        )
        .first()
    )
    if exists:
        raise HTTPException(status_code=409, detail="Référence cadastrale déjà utilisée")

    parcel = LandParcel(
        organization_id=user.organization_id,
        housing_program_id=payload.housing_program_id,
        cadastral_ref=payload.cadastral_ref,
        commune=payload.commune,
        quartier=payload.quartier,
        area_m2=money(payload.area_m2),
        status=payload.status,
        title_number=payload.title_number,
        notes=payload.notes,
    )
    db.add(parcel)
    write_audit(
        db,
        action="immobilier.parcel.create",
        entity_type="land_parcel",
        entity_id=parcel.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"cadastral_ref": parcel.cadastral_ref, "area_m2": str(parcel.area_m2)},
    )
    db.commit()
    db.refresh(parcel)
    return parcel


@router.get("/parcels/{parcel_id}", response_model=LandParcelResponse)
def get_parcel(
    parcel_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*PROGRAM_READ)),
) -> LandParcel:
    return _parcel_or_404(db, parcel_id, user.organization_id)


@router.patch("/parcels/{parcel_id}", response_model=LandParcelResponse)
def update_parcel(
    parcel_id: UUID,
    payload: LandParcelUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*PARCEL_WRITE)),
) -> LandParcel:
    parcel = _parcel_or_404(db, parcel_id, user.organization_id)
    data = payload.model_dump(exclude_unset=True)
    if "area_m2" in data and data["area_m2"] is not None:
        data["area_m2"] = money(data["area_m2"])
    for key, value in data.items():
        setattr(parcel, key, value)
    write_audit(
        db,
        action="immobilier.parcel.update",
        entity_type="land_parcel",
        entity_id=parcel.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={k: str(v) for k, v in data.items()},
    )
    db.commit()
    db.refresh(parcel)
    return parcel


# --- Units ---


@router.get("/units", response_model=list[HousingUnitResponse])
def list_units(
    program_id: UUID | None = Query(default=None),
    status: str | None = Query(default=None),
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*PROGRAM_READ, "citizen")),
) -> list[HousingUnit]:
    q = db.query(HousingUnit).filter(HousingUnit.organization_id == user.organization_id)
    if program_id:
        q = q.filter(HousingUnit.housing_program_id == program_id)
    if status:
        q = q.filter(HousingUnit.status == status)
    # Citoyens : uniquement logements disponibles/attribués visibles (pas draft)
    if user.space == "citizen":
        q = q.filter(HousingUnit.status.in_(["available", "reserved", "attributed"]))
    return q.order_by(HousingUnit.code).limit(500).all()


@router.post("/units", response_model=HousingUnitResponse, status_code=201)
def create_unit(
    payload: HousingUnitCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*UNIT_WRITE)),
) -> HousingUnit:
    _program_or_404(db, payload.housing_program_id, user.organization_id)
    if payload.land_parcel_id is not None:
        parcel = _parcel_or_404(db, payload.land_parcel_id, user.organization_id)
        if parcel.housing_program_id != payload.housing_program_id:
            raise HTTPException(
                status_code=400,
                detail="La parcelle n'appartient pas au programme indiqué",
            )

    exists = (
        db.query(HousingUnit)
        .filter(
            HousingUnit.organization_id == user.organization_id,
            HousingUnit.code == payload.code,
        )
        .first()
    )
    if exists:
        raise HTTPException(status_code=409, detail="Code logement déjà utilisé")

    unit = HousingUnit(
        organization_id=user.organization_id,
        housing_program_id=payload.housing_program_id,
        land_parcel_id=payload.land_parcel_id,
        code=payload.code,
        typology=payload.typology,
        surface_m2=money(payload.surface_m2),
        price_gnf=money(payload.price_gnf),
        status=payload.status,
        building_block=payload.building_block,
        floor_number=payload.floor_number,
    )
    db.add(unit)
    write_audit(
        db,
        action="immobilier.unit.create",
        entity_type="housing_unit",
        entity_id=unit.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"code": unit.code, "price_gnf": str(unit.price_gnf)},
    )
    db.commit()
    db.refresh(unit)
    return unit


@router.get("/units/{unit_id}", response_model=HousingUnitResponse)
def get_unit(
    unit_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*PROGRAM_READ, "citizen")),
) -> HousingUnit:
    unit = _unit_or_404(db, unit_id, user.organization_id)
    if user.space == "citizen" and unit.status == "draft":
        raise HTTPException(status_code=404, detail="Logement introuvable")
    return unit


@router.patch("/units/{unit_id}", response_model=HousingUnitResponse)
def update_unit(
    unit_id: UUID,
    payload: HousingUnitUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*UNIT_WRITE)),
) -> HousingUnit:
    unit = _unit_or_404(db, unit_id, user.organization_id)
    data = payload.model_dump(exclude_unset=True)
    if "land_parcel_id" in data and data["land_parcel_id"] is not None:
        parcel = _parcel_or_404(db, data["land_parcel_id"], user.organization_id)
        if parcel.housing_program_id != unit.housing_program_id:
            raise HTTPException(
                status_code=400,
                detail="La parcelle n'appartient pas au programme du logement",
            )
    if "surface_m2" in data and data["surface_m2"] is not None:
        data["surface_m2"] = money(data["surface_m2"])
    if "price_gnf" in data and data["price_gnf"] is not None:
        data["price_gnf"] = money(data["price_gnf"])
    for key, value in data.items():
        setattr(unit, key, value)
    write_audit(
        db,
        action="immobilier.unit.update",
        entity_type="housing_unit",
        entity_id=unit.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={k: str(v) for k, v in data.items()},
    )
    db.commit()
    db.refresh(unit)
    return unit


# --- Attributions ---


@router.get("/attributions", response_model=list[UnitAttributionResponse])
def list_attributions(
    status: str | None = Query(default=None),
    db: Session = Depends(get_db),
    user: User = Depends(
        require_spaces(*ATTRIBUTION_PROPOSE, *ATTRIBUTION_DECIDE, "instructor")
    ),
) -> list[UnitAttribution]:
    q = db.query(UnitAttribution).filter(
        UnitAttribution.organization_id == user.organization_id
    )
    if status:
        q = q.filter(UnitAttribution.status == status)
    return q.order_by(UnitAttribution.proposed_at.desc()).limit(200).all()


@router.post(
    "/attributions/propose",
    response_model=UnitAttributionResponse,
    status_code=201,
)
def propose_unit_attribution(
    payload: AttributionProposeRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*ATTRIBUTION_PROPOSE)),
) -> UnitAttribution:
    attribution = propose_attribution(
        db,
        user=user,
        housing_unit_id=payload.housing_unit_id,
        citizen_profile_id=payload.citizen_profile_id,
        housing_application_id=payload.housing_application_id,
        proposal_notes=payload.proposal_notes,
    )
    db.commit()
    db.refresh(attribution)
    return attribution


@router.post(
    "/attributions/{attribution_id}/decision",
    response_model=UnitAttributionResponse,
)
def decide_unit_attribution(
    attribution_id: UUID,
    payload: AttributionDecisionRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*ATTRIBUTION_DECIDE)),
) -> UnitAttribution:
    attribution = decide_attribution(
        db,
        user=user,
        attribution_id=attribution_id,
        decision=payload.decision,
        decision_notes=payload.decision_notes,
    )
    db.commit()
    db.refresh(attribution)
    return attribution


@router.get("/attributions/{attribution_id}", response_model=UnitAttributionResponse)
def get_attribution(
    attribution_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(
        require_spaces(*ATTRIBUTION_PROPOSE, *ATTRIBUTION_DECIDE, "instructor")
    ),
) -> UnitAttribution:
    row = (
        db.query(UnitAttribution)
        .filter(
            UnitAttribution.id == attribution_id,
            UnitAttribution.organization_id == user.organization_id,
        )
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Attribution introuvable")
    return row


# --- Land registry ---


@router.get("/land-registry", response_model=list[LandRegistryRecordResponse])
def list_registry(
    parcel_id: UUID | None = Query(default=None),
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("land_officer", "promoter", "admin", "director")),
) -> list[LandRegistryRecord]:
    q = db.query(LandRegistryRecord).filter(
        LandRegistryRecord.organization_id == user.organization_id
    )
    if parcel_id:
        q = q.filter(LandRegistryRecord.land_parcel_id == parcel_id)
    return q.order_by(LandRegistryRecord.recorded_on.desc()).limit(500).all()


@router.post(
    "/land-registry",
    response_model=LandRegistryRecordResponse,
    status_code=201,
)
def create_registry_record(
    payload: LandRegistryRecordCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces(*REGISTRY_WRITE)),
) -> LandRegistryRecord:
    _parcel_or_404(db, payload.land_parcel_id, user.organization_id)
    exists = (
        db.query(LandRegistryRecord)
        .filter(
            LandRegistryRecord.organization_id == user.organization_id,
            LandRegistryRecord.reference == payload.reference,
        )
        .first()
    )
    if exists:
        raise HTTPException(status_code=409, detail="Référence registre déjà utilisée")

    record = LandRegistryRecord(
        organization_id=user.organization_id,
        land_parcel_id=payload.land_parcel_id,
        record_type=payload.record_type,
        reference=payload.reference,
        holder_name=payload.holder_name,
        recorded_on=payload.recorded_on,
        status=payload.status,
        notes=payload.notes,
    )
    db.add(record)
    write_audit(
        db,
        action="immobilier.land_registry.create",
        entity_type="land_registry_record",
        entity_id=record.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"reference": record.reference, "type": record.record_type},
    )
    db.commit()
    db.refresh(record)
    return record
