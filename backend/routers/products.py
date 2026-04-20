"""
Product Routes
Endpoints for fetching products filtered by vehicle compatibility,
browsing all products, category listing, and product detail.
"""

from typing import Optional

from fastapi import APIRouter, Depends, Query, HTTPException, Path
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select
from sqlalchemy import and_, func
from sqlalchemy.orm import selectinload

from database import get_session
from models import (
    Product, ProductVehicleModel, VehicleModel, Brand,
    ProductRead, ProductDetailRead, VehicleModelBrief, CategoryInfo,
)

router = APIRouter(prefix="/products", tags=["products"])

# Allowed categories for validation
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

# Category slug mapping
CATEGORY_SLUG_MAP = {cat.lower().replace(" ", "-"): cat for cat in ALLOWED_CATEGORIES}


@router.get("/categories", response_model=list[CategoryInfo])
async def get_categories(session: AsyncSession = Depends(get_session)):
    """Get all product categories with counts"""
    result = await session.execute(
        select(Product.category, func.count(Product.id).label("count"))
        .where(Product.is_active == True)
        .group_by(Product.category)
        .order_by(Product.category)
    )
    rows = result.all()

    categories = []
    for name, count in rows:
        slug = name.lower().replace(" ", "-")
        categories.append(CategoryInfo(name=name, slug=slug, product_count=count))
    return categories


def _product_to_read(product: Product) -> ProductRead:
    """Convert a Product ORM object to ProductRead with parsed colors/sizes"""
    return ProductRead(
        id=product.id,
        product_id=product.product_id,
        name=product.name,
        description=product.description,
        price=product.price,
        category=product.category,
        image_url=product.image_url,
        thumbnail_url=product.thumbnail_url,
        sku=product.sku,
        is_active=product.is_active,
        available_colors=product.colors_list,
        available_sizes=product.sizes_list,
        color_images=product.color_images_dict,
    )


@router.get("/all", response_model=list[ProductRead])
async def get_all_products(
    category: Optional[str] = Query(None, description="Filter by category name"),
    q: Optional[str] = Query(None, description="Search products by name"),
    sort: str = Query("name", description="Sort by: name, price_asc, price_desc, newest"),
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(20, ge=1, le=100, description="Items per page"),
    session: AsyncSession = Depends(get_session),
):
    """Browse all active products with optional filtering, search, and sorting"""
    stmt = select(Product).where(Product.is_active == True)

    # Text search filter
    if q and q.strip():
        search_term = f"%{q.strip()}%"
        stmt = stmt.where(Product.name.ilike(search_term))

    # Category filter
    if category:
        # Try slug first, then exact name
        resolved = CATEGORY_SLUG_MAP.get(category.lower().replace(" ", "-"), category)
        stmt = stmt.where(Product.category == resolved)

    # Sorting
    if sort == "price_asc":
        stmt = stmt.order_by(Product.price.asc())
    elif sort == "price_desc":
        stmt = stmt.order_by(Product.price.desc())
    elif sort == "newest":
        stmt = stmt.order_by(Product.created_at.desc())
    else:
        stmt = stmt.order_by(Product.name)

    # Pagination
    offset = (page - 1) * limit
    stmt = stmt.offset(offset).limit(limit)

    result = await session.execute(stmt)
    products = result.scalars().all()
    return [_product_to_read(p) for p in products]


@router.get("/{product_id}", response_model=ProductDetailRead)
async def get_product_detail(
    product_id: int = Path(..., description="Product ID"),
    session: AsyncSession = Depends(get_session),
):
    """Get full product detail with compatible vehicles"""
    result = await session.execute(
        select(Product)
        .where(Product.id == product_id, Product.is_active == True)
        .options(
            selectinload(Product.vehicle_models).selectinload(VehicleModel.brand)
        )
    )
    product = result.scalar_one_or_none()

    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    # Build compatible vehicles list
    compatible = []
    for vm in product.vehicle_models:
        compatible.append(VehicleModelBrief(
            id=vm.id,
            name=vm.name,
            year=vm.year,
            brand_name=vm.brand.name,
        ))

    return ProductDetailRead(
        id=product.id,
        product_id=product.product_id,
        name=product.name,
        description=product.description,
        price=product.price,
        quantity_in_stock=product.quantity_in_stock,
        category=product.category,
        image_url=product.image_url,
        thumbnail_url=product.thumbnail_url,
        sku=product.sku,
        is_active=product.is_active,
        created_at=product.created_at,
        available_colors=product.colors_list,
        available_sizes=product.sizes_list,
        color_images=product.color_images_dict,
        compatible_vehicles=compatible,
    )


@router.get("", response_model=list[ProductRead])
async def get_products(
    brand_id: int = Query(..., description="Brand ID"),
    model_id: int = Query(..., description="Vehicle Model ID"),
    category: Optional[str] = Query(None, description="Optional category filter"),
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
        if category not in ALLOWED_CATEGORIES:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid category. Allowed categories: {', '.join(sorted(ALLOWED_CATEGORIES))}"
            )
        stmt = stmt.where(Product.category == category)

    result = await session.execute(stmt)
    products = result.scalars().all()
    return [_product_to_read(p) for p in products]
