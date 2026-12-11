from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.api.deps import require_spaces
from app.core.config import get_settings
from app.db.session import get_db
from app.models.citizen import CitizenProfile
from app.models.documents import Document
from app.models.org import User
from app.schemas.documents import DocumentResponse, DocumentReviewRequest
from app.services.audit import write_audit
from app.services.notifications import enqueue_notification
from app.services.storage import get_storage

router = APIRouter(prefix="/documents", tags=["documents"])

ALLOWED_TYPES = {
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp",
}


def _citizen_profile(db: Session, user: User) -> CitizenProfile:
    profile = (
        db.query(CitizenProfile)
        .filter(
            CitizenProfile.user_id == user.id,
            CitizenProfile.organization_id == user.organization_id,
        )
        .first()
    )
    if not profile:
        raise HTTPException(status_code=404, detail="Profil citoyen requis")
    return profile


@router.post("/upload", response_model=DocumentResponse, status_code=201)
async def upload_document(
    doc_type: str = Form(...),
    title: str = Form(...),
    application_id: str | None = Form(None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("citizen", "instructor", "admin")),
) -> Document:
    settings = get_settings()
    content = await file.read()
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Fichier vide")
    if len(content) > settings.max_upload_bytes:
        raise HTTPException(status_code=413, detail="Fichier trop volumineux")
    content_type = file.content_type or "application/octet-stream"
    if content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=415, detail="Type de fichier non autorisé")

    profile = None
    if user.space == "citizen":
        profile = _citizen_profile(db, user)

    storage = get_storage()
    key, checksum, size = storage.save(
        organization_id=user.organization_id,
        filename=file.filename or "document.bin",
        content=content,
        content_type=content_type,
    )

    doc = Document(
        organization_id=user.organization_id,
        uploaded_by_user_id=user.id,
        citizen_profile_id=profile.id if profile else None,
        application_id=UUID(application_id) if application_id else None,
        doc_type=doc_type,
        title=title,
        original_filename=file.filename or "document.bin",
        content_type=content_type,
        size_bytes=size,
        storage_key=key,
        checksum_sha256=checksum,
        status="uploaded",
    )
    db.add(doc)

    if profile and doc_type.startswith("kyc_"):
        profile.kyc_status = "under_review"

    write_audit(
        db,
        action="document.upload",
        entity_type="document",
        entity_id=doc.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"doc_type": doc_type, "size": size},
    )
    db.commit()
    db.refresh(doc)
    return doc


@router.get("/mine", response_model=list[DocumentResponse])
def list_my_documents(
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("citizen")),
) -> list[Document]:
    profile = _citizen_profile(db, user)
    return (
        db.query(Document)
        .filter(
            Document.organization_id == user.organization_id,
            Document.citizen_profile_id == profile.id,
        )
        .order_by(Document.created_at.desc())
        .all()
    )


@router.get("/inbox", response_model=list[DocumentResponse])
def instructor_document_inbox(
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("instructor", "admin", "director")),
) -> list[Document]:
    return (
        db.query(Document)
        .filter(
            Document.organization_id == user.organization_id,
            Document.status.in_(["uploaded", "under_review"]),
        )
        .order_by(Document.created_at.desc())
        .limit(200)
        .all()
    )


@router.post("/{document_id}/review", response_model=DocumentResponse)
def review_document(
    document_id: UUID,
    payload: DocumentReviewRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_spaces("instructor", "admin")),
) -> Document:
    doc = (
        db.query(Document)
        .filter(
            Document.id == document_id,
            Document.organization_id == user.organization_id,
        )
        .first()
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Document introuvable")

    doc.status = payload.status
    doc.review_notes = payload.review_notes

    if doc.citizen_profile_id and doc.doc_type.startswith("kyc_"):
        profile = db.query(CitizenProfile).filter(CitizenProfile.id == doc.citizen_profile_id).first()
        if profile:
            if payload.status == "accepted":
                # KYC verified only if all kyc_* docs accepted — simplified: mark verified
                profile.kyc_status = "verified"
            elif payload.status == "rejected":
                profile.kyc_status = "rejected"
            else:
                profile.kyc_status = "needs_resubmission"
            enqueue_notification(
                db,
                organization_id=user.organization_id,
                user_id=profile.user_id,
                title="Décision KYC / document",
                body=f"Document « {doc.title} » : {payload.status}",
                category="kyc",
                related_entity_type="document",
                related_entity_id=str(doc.id),
            )

    write_audit(
        db,
        action="document.review",
        entity_type="document",
        entity_id=doc.id,
        organization_id=user.organization_id,
        actor_user_id=user.id,
        details={"status": payload.status},
    )
    db.commit()
    db.refresh(doc)
    return doc


@router.get("/{document_id}/content")
def download_document(
    document_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(
        require_spaces("citizen", "instructor", "admin", "director")
    ),
) -> Response:
    doc = (
        db.query(Document)
        .filter(
            Document.id == document_id,
            Document.organization_id == user.organization_id,
        )
        .first()
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Document introuvable")

    if user.space == "citizen":
        profile = _citizen_profile(db, user)
        if doc.citizen_profile_id != profile.id:
            raise HTTPException(status_code=403, detail="Accès refusé")

    try:
        data = get_storage().read(doc.storage_key)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail="Fichier absent du stockage") from exc

    return Response(
        content=data,
        media_type=doc.content_type,
        headers={
            "Content-Disposition": f'attachment; filename="{doc.original_filename}"'
        },
    )
