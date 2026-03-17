"""
Product Routes
Endpoints for fetching products filtered by vehicle compatibility
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select
from sqlalchemy import and_

from database import get_session
from models import Product, ProductVehicleModel, VehicleModel, ProductRead

router = APIRouter(prefix="/products", tags=["products"])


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

    if category:
        stmt = stmt.where(Product.category == category)

    result = await session.execute(stmt)
    products = result.scalars().all()
    return products
