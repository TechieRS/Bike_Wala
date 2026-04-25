"""
Bikewala API — FastAPI Application Entry Point
Indian Motorcycle Spare Parts E-commerce Platform

Production-ready with structured logging, security headers, and health checks.
"""

import logging
import sys
import time
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response

from config import settings
from database import create_db_and_tables, engine
from routers import vehicles, products, payments, auth, cart, orders, profile, seo, reviews, admin


# ── Structured Logging ──────────────────────────────────────────────

def setup_logging():
    """Configure structured logging based on environment."""
    log_format = (
        "%(asctime)s | %(levelname)-8s | %(name)s | %(message)s"
        if settings.is_production
        else "%(asctime)s | %(levelname)-8s | %(message)s"
    )

    logging.basicConfig(
        level=getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO),
        format=log_format,
        stream=sys.stdout,
        force=True,
    )

    # Silence noisy libraries in production
    if settings.is_production:
        logging.getLogger("sqlalchemy.engine").setLevel(logging.WARNING)
        logging.getLogger("uvicorn.access").setLevel(logging.WARNING)

    return logging.getLogger("bikewala")


logger = setup_logging()
BASE_DIR = Path(__file__).resolve().parent


# ── Middleware ───────────────────────────────────────────────────────

class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Add security headers to all responses."""

    async def dispatch(self, request: Request, call_next):
        response: Response = await call_next(request)

        # Security headers
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"

        # Content Security Policy (adjust as needed for frontend)
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; "
            "script-src 'self' 'unsafe-inline' https://checkout.razorpay.com; "
            "style-src 'self' 'unsafe-inline'; "
            "img-src 'self' data: https:; "
            "frame-src https://api.razorpay.com https://checkout.razorpay.com; "
            "connect-src 'self' http://localhost:8000 https://api.razorpay.com https://lumberjack.razorpay.com;"
        )

        # HSTS for production
        if settings.is_production:
            response.headers["Strict-Transport-Security"] = (
                "max-age=31536000; includeSubDomains; preload"
            )

        return response


class RequestSizeLimitMiddleware(BaseHTTPMiddleware):
    """Limit request body size to prevent DoS attacks."""

    MAX_SIZE = 10 * 1024 * 1024  # 10 MB

    async def dispatch(self, request: Request, call_next):
        content_length = request.headers.get("content-length")
        if content_length and int(content_length) > self.MAX_SIZE:
            return Response(
                content='{"detail": "Request body too large"}',
                status_code=413,
                media_type="application/json"
            )
        return await call_next(request)


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    """Log request method, path, status, and timing."""

    async def dispatch(self, request: Request, call_next):
        start_time = time.time()
        response = await call_next(request)
        duration_ms = round((time.time() - start_time) * 1000, 1)

        # Skip health check and static file logging to reduce noise
        path = request.url.path
        if path not in ("/api/health", "/favicon.ico") and not path.startswith("/static"):
            logger.info(
                "%s %s → %d (%sms)",
                request.method, path, response.status_code, duration_ms,
            )

        return response


# ── Lifespan ────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup: create DB tables, log config. Shutdown: cleanup."""
    logger.info("Starting Bikewala API [%s]", settings.ENVIRONMENT)
    logger.info("Database: %s", "PostgreSQL" if "postgresql" in settings.DATABASE_URL else "SQLite")
    logger.info("CORS origins: %s", settings.CORS_ORIGINS)
    logger.info("Razorpay: %s", "configured" if settings.RAZORPAY_KEY_ID else "demo mode")

    await create_db_and_tables()
    logger.info("Database tables initialized")

    yield

    logger.info("Shutting down Bikewala API")


# ── App ─────────────────────────────────────────────────────────────

app = FastAPI(
    title="Bikewala API",
    description="Indian Motorcycle Spare Parts Platform",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/api/docs" if settings.is_development else None,
    redoc_url="/api/redoc" if settings.is_development else None,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

# Security, size limit, and logging middleware
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RequestSizeLimitMiddleware)
app.add_middleware(RequestLoggingMiddleware)

# Routers — mounted under /api prefix
app.include_router(auth.router, prefix="/api")
app.include_router(vehicles.router, prefix="/api")
app.include_router(products.router, prefix="/api")
app.include_router(payments.router, prefix="/api")
app.include_router(cart.router, prefix="/api")
app.include_router(orders.router, prefix="/api")
app.include_router(profile.router, prefix="/api")
app.include_router(reviews.router, prefix="/api")
app.include_router(admin.router, prefix="/api")
app.include_router(seo.router)

# Static files — product images, fallbacks
app.mount("/static", StaticFiles(directory=BASE_DIR / "static"), name="static")


# ── Health Check ────────────────────────────────────────────────────

@app.get("/api/health")
async def health_check():
    """Enhanced health check with database connectivity test."""
    from sqlalchemy import text
    from database import async_session

    db_status = "healthy"
    try:
        async with async_session() as session:
            await session.execute(text("SELECT 1"))
    except Exception:
        db_status = "unhealthy"

    is_healthy = db_status == "healthy"

    return {
        "status": "healthy" if is_healthy else "degraded",
        "service": "bikewala-api",
        "environment": settings.ENVIRONMENT,
        "database": db_status,
        "payments": "configured" if settings.RAZORPAY_KEY_ID else "demo",
    }
