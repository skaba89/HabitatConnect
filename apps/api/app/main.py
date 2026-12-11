from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.api.v1.router import api_router
from app.core.config import get_settings


class SecFetchSiteGuard(BaseHTTPMiddleware):
    """Refuse cross-site state-changing requests when Sec-Fetch-Site is present and foreign.

    Browser traffic should hit the API via the Next.js same-origin proxy so that
    Sec-Fetch-Site is `same-origin`. Direct API tooling (curl, pytest) omits the header.
    """

    SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}

    async def dispatch(self, request: Request, call_next):
        if request.method not in self.SAFE_METHODS:
            site = request.headers.get("sec-fetch-site")
            if site is not None and site not in {"same-origin", "none"}:
                return JSONResponse(
                    status_code=403,
                    content={"detail": "Cross-site state-changing request blocked"},
                )
        return await call_next(request)


@asynccontextmanager
async def lifespan(_: FastAPI):
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        lifespan=lifespan,
        docs_url="/docs" if settings.environment != "prod" else None,
        redoc_url="/redoc" if settings.environment != "prod" else None,
    )
    app.add_middleware(SecFetchSiteGuard)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.include_router(api_router, prefix=settings.api_v1_prefix)

    @app.get("/health")
    def health() -> dict[str, str]:
        return {
            "status": "ok",
            "service": "habitalink-api",
            "version": settings.app_version,
            "environment": settings.environment,
        }

    return app


app = create_app()
