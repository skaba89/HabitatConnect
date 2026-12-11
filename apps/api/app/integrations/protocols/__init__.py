"""Protocoles d'adaptateurs d'interopérabilité DSIG 360."""

from app.integrations.protocols.ai_gateway import DsigAiGatewayProtocol
from app.integrations.protocols.email import EmailGatewayProtocol
from app.integrations.protocols.kora_finance import KoraFinanceProtocol
from app.integrations.protocols.mobile_money import MobileMoneyGatewayProtocol
from app.integrations.protocols.sms import SmsGatewayProtocol

__all__ = [
    "DsigAiGatewayProtocol",
    "EmailGatewayProtocol",
    "KoraFinanceProtocol",
    "MobileMoneyGatewayProtocol",
    "SmsGatewayProtocol",
]
