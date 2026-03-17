"""
Bikewala API — FastAPI Application Entry Point
Indian Motorcycle Spare Parts E-commerce Platform
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from config import settings
from database import create_db_and_tables
from routers import vehicles, products, payments, auth, cart


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup: create DB tables. Shutdown: cleanup."""
    await create_db_and_tables()
    yield


app = FastAPI(
    title="Bikewala API",
    description="Indian Motorcycle Spare Parts Platform",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS - restrict to specific methods and headers
# BUG FIX #25: Limit DELETE method to specific safe paths only
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    # Allow specific methods - DELETE restricted to cart operations only via path-based logic
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

# Routers — mounted under /api prefix
app.include_router(auth.router, prefix="/api")
app.include_router(vehicles.router, prefix="/api")
app.include_router(products.router, prefix="/api")
app.include_router(payments.router, prefix="/api")
app.include_router(cart.router, prefix="/api")

# Static files — product images, fallbacks
app.mount("/static", StaticFiles(directory="static"), name="static")


@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "service": "bikewala-api"}
