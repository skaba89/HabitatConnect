from fastapi import APIRouter

from app.api.v1.routes import (
    admin,
    analytics,
    applications,
    auth,
    claims,
    citizens,
    commission,
    documents,
    eligibility,
    finance,
    immobilier,
    instruction,
    integrations,
    lending,
    notifications,
)

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(citizens.router)
api_router.include_router(applications.router)
api_router.include_router(finance.router)
api_router.include_router(lending.router)
api_router.include_router(commission.router)
api_router.include_router(immobilier.router)
api_router.include_router(documents.router)
api_router.include_router(eligibility.router)
api_router.include_router(instruction.router)
api_router.include_router(notifications.router)
api_router.include_router(claims.router)
api_router.include_router(admin.router)
api_router.include_router(analytics.router)
api_router.include_router(integrations.router)
