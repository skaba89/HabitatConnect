from fastapi import APIRouter

from app.api.v1.routes import admin, applications, auth, citizens, finance

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(citizens.router)
api_router.include_router(applications.router)
api_router.include_router(finance.router)
api_router.include_router(admin.router)
