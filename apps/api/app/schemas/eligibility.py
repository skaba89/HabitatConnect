from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, Field


class RuleSetCreate(BaseModel):
    code: str = Field(min_length=2, max_length=64)
    name: str
    description: str | None = None
    rules: list[dict[str, Any]] = Field(default_factory=list)
    activate: bool = False


class RuleSetResponse(BaseModel):
    id: UUID
    code: str
    name: str
    version: int
    is_active: bool
    description: str | None
    rules: list[dict[str, Any]]
    published_at: datetime | None
    created_at: datetime


class EvaluateRequest(BaseModel):
    application_id: UUID
    rule_set_id: UUID | None = None


class HumanDecisionRequest(BaseModel):
    human_decision: str = Field(pattern="^(confirmed_eligible|confirmed_ineligible|deferred)$")
    human_notes: str | None = None


class EvaluationResponse(BaseModel):
    id: UUID
    application_id: UUID
    rule_set_id: UUID
    result: str
    details: list[dict[str, Any]]
    human_decision: str | None
    human_notes: str | None
    evaluated_at: datetime
