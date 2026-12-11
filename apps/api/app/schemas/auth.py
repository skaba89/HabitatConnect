from uuid import UUID

from pydantic import BaseModel, EmailStr, Field


class RegisterCitizenRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=255)
    phone: str = Field(min_length=8, max_length=32)
    email: EmailStr | None = None
    password: str = Field(min_length=8, max_length=128)
    organization_code: str = "AGUIFIL-DEMO"


class LoginRequest(BaseModel):
    identifier: str = Field(description="Email or phone")
    password: str
    organization_code: str = "AGUIFIL-DEMO"


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: UUID
    organization_id: UUID
    full_name: str
    space: str
    roles: list[str]


class UserMeResponse(BaseModel):
    id: UUID
    organization_id: UUID
    full_name: str
    email: str | None
    phone: str | None
    space: str
    roles: list[str]
    is_superadmin: bool
