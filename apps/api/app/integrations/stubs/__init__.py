"""Implémentations stub — zero live network par défaut."""

from app.integrations.stubs.ai_gateway import DsigAiGatewayStub
from app.integrations.stubs.email import EmailGatewayStub
from app.integrations.stubs.kora_finance import KoraFinanceStub
from app.integrations.stubs.mobile_money import MobileMoneyGatewayStub
from app.integrations.stubs.sms import SmsGatewayStub

__all__ = [
    "DsigAiGatewayStub",
    "EmailGatewayStub",
    "KoraFinanceStub",
    "MobileMoneyGatewayStub",
    "SmsGatewayStub",
]
