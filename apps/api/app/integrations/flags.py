"""Flags d'activation live des intégrations — OFF par défaut, zero network.

Documentés dans ``docs/INTEGRATION_STATUS.md`` et ``apps/api/.env.example``.
Aucun secret réel n'est requis pour le mode stub.
"""

from __future__ import annotations

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class IntegrationFlags(BaseSettings):
    """Tous les flags live sont ``False`` par défaut.

    Même si un flag est activé, les stubs actuels refusent le réseau tant
    qu'aucune implémentation live n'est fournie (leader architecture).
    """

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    integrations_live_enabled: bool = False
    dsig_ai_gateway_live: bool = False
    kora_finance_live: bool = False
    sms_gateway_live: bool = False
    email_gateway_live: bool = False
    mobile_money_live: bool = False

    def is_live(self, adapter_flag: bool) -> bool:
        return bool(self.integrations_live_enabled and adapter_flag)


@lru_cache
def get_integration_flags() -> IntegrationFlags:
    return IntegrationFlags()
