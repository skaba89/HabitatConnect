"""Endpoints statut / santé / contrat des adaptateurs d'interopérabilité."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.api.deps import require_spaces
from app.integrations.flags import get_integration_flags
from app.integrations.registry import get_registry
from app.models.org import User

router = APIRouter(prefix="/integrations", tags=["integrations"])

# Lecture registre : direction / admin / finance (pas de citoyen)
_READ_SPACES = ("admin", "director", "finance_officer", "superadmin")


class IntegrationListItem(BaseModel):
    id: str
    name: str
    category: str
    protocol: str
    status: str
    capabilities: list[str]
    live_enabled: bool
    notes: str


class IntegrationListResponse(BaseModel):
    integrations: list[IntegrationListItem]
    live_master_enabled: bool = Field(
        description="INTEGRATIONS_LIVE_ENABLED (toujours false sauf config explicite)"
    )
    disclaimer: str = (
        "Adaptateurs stub — zero réseau live par défaut. "
        "Aucun mock ne doit être présenté comme intégration réelle."
    )


class IntegrationHealthResponse(BaseModel):
    id: str
    outcome: str
    message: str
    reference: str | None = None
    data: dict[str, Any] = Field(default_factory=dict)
    live_network_used: bool
    checked_at: str


class IntegrationContractResponse(BaseModel):
    id: str
    contract: dict[str, Any]


@router.get("", response_model=IntegrationListResponse)
def list_integrations(
    user: User = Depends(require_spaces(*_READ_SPACES)),
) -> IntegrationListResponse:
    _ = user
    registry = get_registry()
    items = [
        IntegrationListItem(**desc.to_dict()) for desc in registry.list_descriptors()
    ]
    return IntegrationListResponse(
        integrations=items,
        live_master_enabled=get_integration_flags().integrations_live_enabled,
    )


@router.get("/{adapter_id}/health", response_model=IntegrationHealthResponse)
def integration_health(
    adapter_id: str,
    user: User = Depends(require_spaces(*_READ_SPACES)),
) -> IntegrationHealthResponse:
    _ = user
    result = get_registry().health(adapter_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Adaptateur introuvable")
    return IntegrationHealthResponse(
        id=adapter_id,
        outcome=result.outcome.value,
        message=result.message,
        reference=result.reference,
        data=result.data,
        live_network_used=result.live_network_used,
        checked_at=result.checked_at,
    )


@router.get("/{adapter_id}/contract", response_model=IntegrationContractResponse)
def integration_contract(
    adapter_id: str,
    user: User = Depends(require_spaces(*_READ_SPACES)),
) -> IntegrationContractResponse:
    _ = user
    contract = get_registry().contract(adapter_id)
    if contract is None:
        raise HTTPException(status_code=404, detail="Adaptateur introuvable")
    return IntegrationContractResponse(id=adapter_id, contract=contract)
