"""API analytics — cockpit direction (lecture seule)."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import require_spaces
from app.db.session import get_db
from app.models.org import User
from app.schemas.analytics import DirectionCockpit
from app.services.analytics import build_direction_cockpit

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/direction", response_model=DirectionCockpit)
def direction_cockpit(
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("admin", "director", "superadmin")),
) -> DirectionCockpit:
    """Synthèse BI tutelle : portefeuille, SLA instruction, attributions, stub recouvrement."""
    return build_direction_cockpit(db, user)
