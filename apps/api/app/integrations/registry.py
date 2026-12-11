"""Registre in-memory des capacités d'interopérabilité DSIG 360."""

from __future__ import annotations

from typing import Any

from app.integrations.base import AdapterResult, IntegrationAdapter, IntegrationDescriptor
from app.integrations.flags import IntegrationFlags, get_integration_flags
from app.integrations.stubs import (
    DsigAiGatewayStub,
    EmailGatewayStub,
    KoraFinanceStub,
    MobileMoneyGatewayStub,
    SmsGatewayStub,
)


class IntegrationRegistry:
    """Catalogue des adaptateurs connus (stubs in-memory, pas de table SQL)."""

    def __init__(
        self,
        adapters: list[IntegrationAdapter] | None = None,
        flags: IntegrationFlags | None = None,
    ) -> None:
        self._flags = flags or get_integration_flags()
        if adapters is None:
            adapters = [
                DsigAiGatewayStub(self._flags),
                KoraFinanceStub(self._flags),
                SmsGatewayStub(self._flags),
                EmailGatewayStub(self._flags),
                MobileMoneyGatewayStub(self._flags),
            ]
        self._by_id: dict[str, IntegrationAdapter] = {a.id: a for a in adapters}

    def list_descriptors(self) -> list[IntegrationDescriptor]:
        return [adapter.descriptor() for adapter in self._by_id.values()]

    def get(self, adapter_id: str) -> IntegrationAdapter | None:
        return self._by_id.get(adapter_id)

    def health(self, adapter_id: str) -> AdapterResult | None:
        adapter = self.get(adapter_id)
        if adapter is None:
            return None
        return adapter.health()

    def contract(self, adapter_id: str) -> dict[str, Any] | None:
        adapter = self.get(adapter_id)
        if adapter is None:
            return None
        return adapter.contract()

    def ids(self) -> list[str]:
        return list(self._by_id.keys())


_REGISTRY: IntegrationRegistry | None = None


def get_registry() -> IntegrationRegistry:
    global _REGISTRY
    if _REGISTRY is None:
        _REGISTRY = IntegrationRegistry()
    return _REGISTRY


def reset_registry_for_tests() -> None:
    """Réinitialise le singleton (pytest uniquement)."""
    global _REGISTRY
    get_integration_flags.cache_clear()
    _REGISTRY = None
