"""
Vehicle Routes
Endpoints for fetching brands and vehicle models
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select
from sqlalchemy.orm import selectinload

from database import get_session
from models import Brand, VehicleModel, BrandRead, VehicleModelRead

router = APIRouter(prefix="/vehicles", tags=["vehicles"])


@router.get("/brands", response_model=list[BrandRead])
async def get_brands(session: AsyncSession = Depends(get_session)):
    """Get all vehicle brands ordered by name"""
    result = await session.execute(select(Brand).order_by(Brand.name))
    brands = result.scalars().all()
    return brands


@router.get("/models", response_model=list[VehicleModelRead])
async def get_models(
    brand_id: int = Query(..., description="Brand ID to filter models"),
    session: AsyncSession = Depends(get_session),
):
    """Get vehicle models for a specific brand"""
    result = await session.execute(
        select(VehicleModel)
        .where(VehicleModel.brand_id == brand_id)
        .options(selectinload(VehicleModel.brand))
        .order_by(VehicleModel.name)
    )
    models = result.scalars().all()
    return models
