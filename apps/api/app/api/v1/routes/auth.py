from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, user_role_codes
from app.core.config import get_settings
from app.core.security import create_access_token, hash_password, verify_password
from app.db.session import get_db
from app.models.citizen import CitizenProfile
from app.models.org import Organization, Role, User, UserRole
from app.schemas.auth import (
    LoginRequest,
    RegisterCitizenRequest,
    TokenResponse,
    UserMeResponse,
)
from app.services.audit import write_audit

router = APIRouter(prefix="/auth", tags=["auth"])


def _token_response(user: User) -> TokenResponse:
    roles = user_role_codes(user)
    token = create_access_token(user.id, org_id=user.organization_id, roles=roles)
    return TokenResponse(
        access_token=token,
        user_id=user.id,
        organization_id=user.organization_id,
        full_name=user.full_name,
        space=user.space,
        roles=roles,
    )


def _set_cookie(response: Response, token: str) -> None:
    settings = get_settings()
    response.set_cookie(
        key="habitalink_access",
        value=token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        max_age=settings.access_token_expire_minutes * 60,
        path="/",
    )


@router.post("/register", response_model=TokenResponse, status_code=201)
def register_citizen(
    payload: RegisterCitizenRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> TokenResponse:
    org = (
        db.query(Organization)
        .filter(Organization.code == payload.organization_code, Organization.is_active.is_(True))
        .first()
    )
    if not org:
        raise HTTPException(status_code=400, detail="Organisation introuvable")

    existing = (
        db.query(User)
        .filter(
            User.organization_id == org.id,
            or_(User.phone == payload.phone, User.email == payload.email),
        )
        .first()
    )
    if existing:
        raise HTTPException(status_code=409, detail="Compte déjà existant")

    user = User(
        organization_id=org.id,
        email=str(payload.email) if payload.email else None,
        phone=payload.phone,
        full_name=payload.full_name,
        password_hash=hash_password(payload.password),
        space="citizen",
    )
    db.add(user)
    db.flush()

    role = (
        db.query(Role)
        .filter(Role.organization_id == org.id, Role.code == "citizen")
        .first()
    )
    if role:
        db.add(UserRole(user_id=user.id, role_id=role.id))

    db.add(
        CitizenProfile(
            organization_id=org.id,
            user_id=user.id,
            nationality="GN",
            household_size=1,
            kyc_status="pending",
        )
    )
    write_audit(
        db,
        action="citizen.register",
        entity_type="user",
        entity_id=user.id,
        organization_id=org.id,
        actor_user_id=user.id,
        ip_address=request.client.host if request.client else None,
    )
    db.commit()
    db.refresh(user)
    result = _token_response(user)
    _set_cookie(response, result.access_token)
    return result


@router.post("/login", response_model=TokenResponse)
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> TokenResponse:
    org = (
        db.query(Organization)
        .filter(Organization.code == payload.organization_code, Organization.is_active.is_(True))
        .first()
    )
    if not org:
        raise HTTPException(status_code=400, detail="Organisation introuvable")

    user = (
        db.query(User)
        .filter(
            User.organization_id == org.id,
            or_(User.email == payload.identifier, User.phone == payload.identifier),
            User.is_active.is_(True),
        )
        .first()
    )
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Identifiants invalides")

    user.last_login_at = datetime.now(UTC)
    write_audit(
        db,
        action="auth.login",
        entity_type="user",
        entity_id=user.id,
        organization_id=org.id,
        actor_user_id=user.id,
        ip_address=request.client.host if request.client else None,
    )
    db.commit()
    result = _token_response(user)
    _set_cookie(response, result.access_token)
    return result


@router.get("/me", response_model=UserMeResponse)
def me(user: User = Depends(get_current_user)) -> UserMeResponse:
    return UserMeResponse(
        id=user.id,
        organization_id=user.organization_id,
        full_name=user.full_name,
        email=user.email,
        phone=user.phone,
        space=user.space,
        roles=user_role_codes(user),
        is_superadmin=user.is_superadmin,
    )


@router.post("/logout", status_code=204)
def logout(response: Response) -> Response:
    response.delete_cookie("habitalink_access", path="/")
    response.status_code = status.HTTP_204_NO_CONTENT
    return response
