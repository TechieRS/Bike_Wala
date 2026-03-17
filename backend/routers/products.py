"""
Product Routes
Endpoints for fetching products filtered by vehicle compatibility
"""

from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select
from sqlalchemy import and_

from database import get_session
from models import Product, ProductVehicleModel, VehicleModel, ProductRead

router = APIRouter(prefix="/products", tags=["products"])

# BUG FIX #30: Define allowed categories to prevent injection/invalid filters
ALLOWED_CATEGORIES = {
    "Crash Guard",
    "Fog Lights",
    "Top Box",
    "Frame Slider",
    "Handlebar",
    "Radiator Guard",
    "Mounts",
    "Engine Guard",
    "Tail Tidy",
    "Visor",
    "Pannier Box",
    "Saddle Stay",
}


@router.get("", response_model=list[ProductRead])
async def get_products(
    brand_id: int = Query(..., description="Brand ID"),
    model_id: int = Query(..., description="Vehicle Model ID"),
    category: str | None = Query(None, description="Optional category filter"),
    session: AsyncSession = Depends(get_session),
):
    """Get products compatible with a specific vehicle model"""
    stmt = (
        select(Product)
        .join(ProductVehicleModel, Product.id == ProductVehicleModel.product_id)
        .join(VehicleModel, VehicleModel.id == ProductVehicleModel.vehicle_model_id)
        .where(
            and_(
                VehicleModel.brand_id == brand_id,
                VehicleModel.id == model_id,
                Product.is_active == True,
            )
        )
        .order_by(Product.name)
    )

    # BUG FIX #30: Validate category is in allowed list
    if category:
        if category not in ALLOWED_CATEGORIES:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid category. Allowed categories: {', '.join(sorted(ALLOWED_CATEGORIES))}"
            )
        stmt = stmt.where(Product.category == category)

    result = await session.execute(stmt)
    products = result.scalars().all()
    return products
