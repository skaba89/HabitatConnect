from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session, joinedload

from app.core.security import safe_decode_token
from app.db.rls import set_current_org
from app.db.session import get_db
from app.models.org import User, UserRole

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    request: Request,
    db: Session = Depends(get_db),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> User:
    token = None
    if credentials and credentials.scheme.lower() == "bearer":
        token = credentials.credentials
    if not token:
        token = request.cookies.get("habitalink_access")
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Non authentifié"
        )

    payload = safe_decode_token(token)
    if not payload or payload.get("type") != "access":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Jeton invalide"
        )

    user = (
        db.query(User)
        .options(joinedload(User.roles).joinedload(UserRole.role))
        .filter(User.id == payload["sub"], User.is_active.is_(True))
        .first()
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Utilisateur introuvable"
        )
    # Tenant context for RLS (effective when DB role has NOBYPASSRLS)
    set_current_org(db, str(user.organization_id))
    return user


def require_spaces(*spaces: str):
    def _inner(user: User = Depends(get_current_user)) -> User:
        if user.is_superadmin or user.space in spaces:
            return user
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Espace non autorisé"
        )

    return _inner


def user_role_codes(user: User) -> list[str]:
    return [link.role.code for link in user.roles if link.role]
