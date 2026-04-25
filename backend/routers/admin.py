"""
Admin Routes
Protected endpoints for product and inventory management.
All endpoints require admin authentication.
"""

import json
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, Query, HTTPException, Path, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from sqlmodel import select
from sqlalchemy import func

from database import get_session
from models import (
    Product, ProductVehicleModel, VehicleModel, Order, OrderItem, Payment, Review,
    AdminProductCreate, AdminProductUpdate, AdminProductRead,
    AdminDashboardStats, StockUpdateRequest, ReviewModerationUpdate, User,
)
from routers.auth import get_admin_user

router = APIRouter(prefix="/admin", tags=["admin"])


# ============================================================================
# DASHBOARD
# ============================================================================

@router.get("/dashboard", response_model=AdminDashboardStats)
async def get_dashboard_stats(
    admin: User = Depends(get_admin_user),
    session: AsyncSession = Depends(get_session),
):
    """Get admin dashboard statistics."""
    # Total products
    total_result = await session.execute(select(func.count(Product.id)))
    total_products = total_result.scalar() or 0

    # Active products
    active_result = await session.execute(
        select(func.count(Product.id)).where(Product.is_active == True)
    )
    active_products = active_result.scalar() or 0

    # Low stock (1-10 items)
    low_stock_result = await session.execute(
        select(func.count(Product.id)).where(
            Product.is_active == True,
            Product.quantity_in_stock > 0,
            Product.quantity_in_stock < Product.reorder_threshold,
        )
    )
    low_stock_count = low_stock_result.scalar() or 0

    # Out of stock
    oos_result = await session.execute(
        select(func.count(Product.id)).where(
            Product.is_active == True,
            Product.quantity_in_stock == 0,
        )
    )
    out_of_stock_count = oos_result.scalar() or 0

    # Total orders
    orders_result = await session.execute(select(func.count(Order.id)))
    total_orders = orders_result.scalar() or 0

    # Total revenue (sum of successful payments)
    revenue_result = await session.execute(
        select(func.coalesce(func.sum(Payment.amount), 0)).where(
            Payment.status == "SUCCESS"
        )
    )
    total_revenue = float(revenue_result.scalar() or 0)

    # Categories count
    cat_result = await session.execute(
        select(func.count(func.distinct(Product.category))).where(Product.is_active == True)
    )
    categories_count = cat_result.scalar() or 0

    return AdminDashboardStats(
        total_products=total_products,
        active_products=active_products,
        low_stock_count=low_stock_count,
        out_of_stock_count=out_of_stock_count,
        total_orders=total_orders,
        total_revenue=total_revenue,
        categories_count=categories_count,
    )


# ============================================================================
# PRODUCT LISTING (admin view — includes inactive products)
# ============================================================================

def _review_stats_subquery():
    return (
        select(
            Review.product_id.label("product_id"),
            func.count(Review.id).label("review_count"),
            func.coalesce(func.avg(Review.rating), 0).label("avg_rating"),
        )
        .group_by(Review.product_id)
        .subquery()
    )


def _product_to_admin_read(
    product: Product,
    avg_rating: float = 0,
    review_count: int = 0,
) -> AdminProductRead:
    """Convert a Product ORM object to AdminProductRead."""
    vehicle_model_ids = [vm.id for vm in product.vehicle_models]
    return AdminProductRead(
        id=product.id,
        product_id=product.product_id,
        title=product.title or product.name,
        name=product.name,
        description=product.description,
        price=product.price,
        cost_price=product.cost_price,
        quantity_in_stock=product.quantity_in_stock,
        reorder_threshold=product.reorder_threshold,
        stock_status=product.stock_status,
        category=product.category,
        image_url=product.image_url,
        thumbnail_url=product.thumbnail_url,
        image_urls=product.image_urls_list,
        sku=product.sku,
        bike_model_compatibility=product.bike_model_compatibility_list,
        is_active=product.is_active,
        available_colors=product.colors_list,
        available_sizes=product.sizes_list,
        color_images=product.color_images_dict,
        vehicle_model_ids=vehicle_model_ids,
        avg_rating=round(float(avg_rating or 0), 1),
        review_count=int(review_count or 0),
        created_at=product.created_at,
        updated_at=product.updated_at,
    )


async def _load_product_for_admin_read(
    session: AsyncSession,
    product_id: int,
) -> tuple[Product, int, float] | None:
    review_stats = _review_stats_subquery()
    result = await session.execute(
        select(
            Product,
            func.coalesce(review_stats.c.review_count, 0).label("review_count"),
            func.coalesce(review_stats.c.avg_rating, 0).label("avg_rating"),
        )
        .outerjoin(review_stats, review_stats.c.product_id == Product.id)
        .where(Product.id == product_id)
        .options(selectinload(Product.vehicle_models))
    )
    row = result.one_or_none()
    return row


@router.get("/products", response_model=list[AdminProductRead])
async def list_admin_products(
    search: Optional[str] = Query(None, description="Search by title/name or SKU"),
    category: Optional[str] = Query(None, description="Filter by category"),
    status: Optional[str] = Query(None, description="active, inactive, low_stock, out_of_stock"),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    admin: User = Depends(get_admin_user),
    session: AsyncSession = Depends(get_session),
):
    """List all products for admin management (includes inactive)."""
    review_stats = _review_stats_subquery()
    stmt = (
        select(
            Product,
            func.coalesce(review_stats.c.review_count, 0).label("review_count"),
            func.coalesce(review_stats.c.avg_rating, 0).label("avg_rating"),
        )
        .outerjoin(review_stats, review_stats.c.product_id == Product.id)
        .options(selectinload(Product.vehicle_models))
    )

    # Search filter
    if search:
        search_term = f"%{search}%"
        stmt = stmt.where(
            (Product.title.ilike(search_term))
            | (Product.name.ilike(search_term))
            | (Product.sku.ilike(search_term))
        )

    # Category filter
    if category:
        stmt = stmt.where(Product.category == category)

    # Status filter
    if status == "active":
        stmt = stmt.where(Product.is_active == True)
    elif status == "inactive":
        stmt = stmt.where(Product.is_active == False)
    elif status == "low_stock":
        stmt = stmt.where(
            Product.is_active == True,
            Product.quantity_in_stock > 0,
            Product.quantity_in_stock < Product.reorder_threshold,
        )
    elif status == "out_of_stock":
        stmt = stmt.where(
            Product.is_active == True,
            Product.quantity_in_stock == 0,
        )

    # Pagination
    offset = (page - 1) * limit
    stmt = stmt.order_by(Product.updated_at.desc()).offset(offset).limit(limit)

    result = await session.execute(stmt)
    rows = result.all()
    return [_product_to_admin_read(product, avg, count) for product, count, avg in rows]


# ============================================================================
# CREATE PRODUCT
# ============================================================================

@router.post("/products", response_model=AdminProductRead, status_code=201)
async def create_product(
    payload: AdminProductCreate,
    admin: User = Depends(get_admin_user),
    session: AsyncSession = Depends(get_session),
):
    """Create a new product."""
    # Check SKU uniqueness
    existing = await session.execute(
        select(Product).where(Product.sku == payload.sku)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="SKU already exists")

    product = Product(
        title=payload.title or payload.name,
        name=payload.name,
        description=payload.description,
        price=payload.price,
        cost_price=payload.cost_price,
        category=payload.category,
        sku=payload.sku,
        quantity_in_stock=payload.quantity_in_stock,
        reorder_threshold=payload.reorder_threshold,
        image_url=payload.image_url or "/static/products/fallback.svg",
        thumbnail_url=payload.thumbnail_url or "/static/products/fallback.svg",
        image_urls=json.dumps(payload.image_urls) if payload.image_urls else None,
        bike_model_compatibility=(
            json.dumps(payload.bike_model_compatibility)
            if payload.bike_model_compatibility else None
        ),
        available_colors=json.dumps(payload.available_colors) if payload.available_colors else None,
        available_sizes=json.dumps(payload.available_sizes) if payload.available_sizes else None,
        color_images=json.dumps(payload.color_images) if payload.color_images else None,
    )
    session.add(product)
    await session.flush()

    # Link vehicle models if provided
    if payload.vehicle_model_ids:
        for vm_id in payload.vehicle_model_ids:
            link = ProductVehicleModel(product_id=product.id, vehicle_model_id=vm_id)
            session.add(link)

    await session.commit()
    loaded = await _load_product_for_admin_read(session, product.id)
    if not loaded:
        raise HTTPException(status_code=500, detail="Product created but could not be loaded")
    product, review_count, avg_rating = loaded
    return _product_to_admin_read(product, avg_rating, review_count)


# ============================================================================
# UPDATE PRODUCT
# ============================================================================

@router.put("/products/{product_id}", response_model=AdminProductRead)
async def update_product(
    product_id: int = Path(...),
    payload: AdminProductUpdate = ...,
    admin: User = Depends(get_admin_user),
    session: AsyncSession = Depends(get_session),
):
    """Update an existing product."""
    result = await session.execute(select(Product).where(Product.id == product_id))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    # Update fields that are provided
    update_data = payload.model_dump(exclude_unset=True)

    # Handle colors/sizes serialization
    if "available_colors" in update_data:
        colors = update_data.pop("available_colors")
        product.available_colors = json.dumps(colors) if colors else None
    if "available_sizes" in update_data:
        sizes = update_data.pop("available_sizes")
        product.available_sizes = json.dumps(sizes) if sizes else None
    if "color_images" in update_data:
        c_imgs = update_data.pop("color_images")
        product.color_images = json.dumps(c_imgs) if c_imgs else None
    if "image_urls" in update_data:
        image_urls = update_data.pop("image_urls")
        product.image_urls = json.dumps(image_urls) if image_urls else None
    if "bike_model_compatibility" in update_data:
        compat = update_data.pop("bike_model_compatibility")
        product.bike_model_compatibility = json.dumps(compat) if compat else None

    # Handle vehicle model IDs
    if "vehicle_model_ids" in update_data:
        vm_ids = update_data.pop("vehicle_model_ids")
        if vm_ids is not None:
            # Remove existing links
            existing_links = await session.execute(
                select(ProductVehicleModel).where(
                    ProductVehicleModel.product_id == product.id
                )
            )
            for link in existing_links.scalars().all():
                await session.delete(link)
            # Add new links
            for vm_id in vm_ids:
                link = ProductVehicleModel(product_id=product.id, vehicle_model_id=vm_id)
                session.add(link)

    # Check SKU uniqueness if being changed
    if "sku" in update_data and update_data["sku"] != product.sku:
        existing = await session.execute(
            select(Product).where(Product.sku == update_data["sku"])
        )
        if existing.scalar_one_or_none():
            raise HTTPException(status_code=400, detail="SKU already exists")

    for field, value in update_data.items():
        setattr(product, field, value)

    # Keep legacy `name` synchronized when admin updates title only.
    if payload.title is not None and payload.name is None:
        product.name = payload.title

    product.updated_at = datetime.now(timezone.utc)
    session.add(product)
    await session.commit()
    loaded = await _load_product_for_admin_read(session, product.id)
    if not loaded:
        raise HTTPException(status_code=500, detail="Product updated but could not be loaded")
    product, review_count, avg_rating = loaded
    return _product_to_admin_read(product, avg_rating, review_count)


# ============================================================================
# DELETE PRODUCT (soft delete)
# ============================================================================

@router.delete("/products/{product_id}")
async def delete_product(
    product_id: int = Path(...),
    admin: User = Depends(get_admin_user),
    session: AsyncSession = Depends(get_session),
):
    """Soft-delete a product (set is_active=False)."""
    result = await session.execute(select(Product).where(Product.id == product_id))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    product.is_active = False
    product.updated_at = datetime.now(timezone.utc)
    session.add(product)
    await session.commit()
    return {"detail": "Product deactivated", "product_id": product_id}


# ============================================================================
# UPDATE STOCK
# ============================================================================

@router.patch("/products/{product_id}/stock", response_model=AdminProductRead)
async def update_stock(
    product_id: int = Path(...),
    payload: StockUpdateRequest = ...,
    admin: User = Depends(get_admin_user),
    session: AsyncSession = Depends(get_session),
):
    """Update product stock quantity."""
    result = await session.execute(select(Product).where(Product.id == product_id))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    product.quantity_in_stock = payload.quantity
    product.updated_at = datetime.now(timezone.utc)
    session.add(product)
    await session.commit()
    loaded = await _load_product_for_admin_read(session, product.id)
    if not loaded:
        raise HTTPException(status_code=500, detail="Product updated but could not be loaded")
    product, review_count, avg_rating = loaded
    return _product_to_admin_read(product, avg_rating, review_count)


# ============================================================================
# CATEGORIES (for admin dropdowns)
# ============================================================================

@router.get("/categories")
async def get_admin_categories(
    admin: User = Depends(get_admin_user),
    session: AsyncSession = Depends(get_session),
):
    """Get all distinct categories for admin dropdowns."""
    result = await session.execute(
        select(Product.category, func.count(Product.id).label("count"))
        .group_by(Product.category)
        .order_by(Product.category)
    )
    return [{"name": row[0], "count": row[1]} for row in result.all()]


# ============================================================================
# VEHICLE MODELS (for admin dropdowns)
# ============================================================================

@router.get("/vehicle-models")
async def get_admin_vehicle_models(
    admin: User = Depends(get_admin_user),
    session: AsyncSession = Depends(get_session),
):
    """Get all vehicle models for admin product form."""
    from models import Brand
    result = await session.execute(
        select(VehicleModel, Brand.name)
        .join(Brand, VehicleModel.brand_id == Brand.id)
        .order_by(Brand.name, VehicleModel.name)
    )
    return [
        {
            "id": vm.id,
            "name": vm.name,
            "year": vm.year,
            "brand_name": brand_name,
        }
        for vm, brand_name in result.all()
    ]


# ============================================================================
# IMAGE UPLOAD
# ============================================================================

@router.post("/upload-image")
async def upload_product_image(
    file: UploadFile = File(...),
    admin: User = Depends(get_admin_user),
):
    """Upload a product image. Returns the URL path."""
    import os

    # Validate file type
    allowed_types = {"image/jpeg", "image/png", "image/webp", "image/svg+xml"}
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file type. Allowed: {', '.join(allowed_types)}"
        )

    # Max 5MB
    contents = await file.read()
    if len(contents) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large. Max 5MB.")

    # Create uploads directory
    upload_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "static", "uploads")
    os.makedirs(upload_dir, exist_ok=True)

    # Generate unique filename
    import uuid
    ext = os.path.splitext(file.filename or "image.png")[1]
    filename = f"{uuid.uuid4().hex[:12]}{ext}"
    filepath = os.path.join(upload_dir, filename)

    with open(filepath, "wb") as f:
        f.write(contents)

    return {"url": f"/static/uploads/{filename}", "filename": filename}


# ============================================================================
# ADMIN ORDERS
# ============================================================================

@router.get("/orders")
async def list_admin_orders(
    status_filter: Optional[str] = Query(None, alias="status", description="Filter by order status"),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    admin: User = Depends(get_admin_user),
    session: AsyncSession = Depends(get_session),
):
    """List all orders for admin management."""
    from sqlalchemy.orm import selectinload
    from models import OrderItem, OrderStatus

    stmt = select(Order).options(
        selectinload(Order.items).selectinload(OrderItem.product),
        selectinload(Order.payment),
    )

    # Status filter
    if status_filter:
        try:
            order_status = OrderStatus(status_filter.upper())
            stmt = stmt.where(Order.status == order_status)
        except ValueError:
            pass  # ignore invalid status

    offset = (page - 1) * limit
    stmt = stmt.order_by(Order.created_at.desc()).offset(offset).limit(limit)

    result = await session.execute(stmt)
    orders = result.scalars().all()

    # Build response with user info
    order_list = []
    for order in orders:
        # Get user info
        user_result = await session.execute(
            select(User).where(User.id == order.user_id)
        )
        user = user_result.scalar_one_or_none()

        order_list.append({
            "id": order.id,
            "order_id": order.order_id,
            "user_name": f"{user.first_name} {user.last_name}" if user else "Unknown",
            "user_email": user.email if user else "",
            "total_amount": order.total_amount,
            "status": order.status.value if hasattr(order.status, 'value') else str(order.status),
            "item_count": len(order.items),
            "shipping_address": order.shipping_address,
            "city": order.city,
            "state": order.state,
            "pincode": order.pincode,
            "payment_status": (
                order.payment.status.value
                if order.payment and hasattr(order.payment.status, 'value')
                else str(order.payment.status) if order.payment
                else "N/A"
            ),
            "payment_method": order.payment.method if order.payment else None,
            "created_at": order.created_at.isoformat() if order.created_at else None,
            "items": [
                {
                    "name": item.product.name,
                    "image_url": item.product.image_url,
                    "quantity": item.quantity,
                    "color": item.selected_color,
                    "size": item.selected_size,
                    "unit_price": item.unit_price,
                }
                for item in order.items
            ]
        })

    return order_list



# Separate model for status update
from pydantic import BaseModel as PydanticBaseModel

class OrderStatusUpdate(PydanticBaseModel):
    status: str


@router.patch("/orders/{order_id}/status")
async def update_order_status(
    payload: OrderStatusUpdate,
    order_id: str = Path(..., description="Order UUID"),
    admin: User = Depends(get_admin_user),
    session: AsyncSession = Depends(get_session),
):
    """Update order status."""
    from models import OrderStatus

    result = await session.execute(
        select(Order).where(Order.order_id == order_id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    try:
        new_status = OrderStatus(payload.status.upper())
    except ValueError:
        valid = [s.value for s in OrderStatus]
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status. Valid values: {', '.join(valid)}"
        )

    order.status = new_status
    session.add(order)
    await session.commit()

    return {
        "detail": "Order status updated",
        "order_id": order_id,
        "new_status": new_status.value,
    }


# ============================================================================
# CUSTOMERS
# ============================================================================

@router.get("/customers")
async def list_admin_customers(
    search: Optional[str] = Query(None, description="Search by name or email"),
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=100),
    admin: User = Depends(get_admin_user),
    session: AsyncSession = Depends(get_session),
):
    """List all customers with order stats."""
    stmt = select(User).where(User.is_admin == False)

    if search:
        search_term = f"%{search}%"
        stmt = stmt.where(
            (User.first_name.ilike(search_term)) |
            (User.last_name.ilike(search_term)) |
            (User.email.ilike(search_term))
        )

    offset = (page - 1) * limit
    stmt = stmt.order_by(User.created_at.desc()).offset(offset).limit(limit)

    result = await session.execute(stmt)
    users = result.scalars().all()

    customer_list = []
    for user in users:
        # Count orders
        order_result = await session.execute(
            select(func.count(Order.id)).where(Order.user_id == user.id)
        )
        order_count = order_result.scalar() or 0

        # Total spent
        spent_result = await session.execute(
            select(func.coalesce(func.sum(Order.total_amount), 0)).where(
                Order.user_id == user.id
            )
        )
        total_spent = float(spent_result.scalar() or 0)

        customer_list.append({
            "id": user.id,
            "user_id": user.user_id,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "email": user.email,
            "phone": user.phone,
            "order_count": order_count,
            "total_spent": total_spent,
            "created_at": user.created_at.isoformat() if user.created_at else None,
        })

    return customer_list


# ============================================================================
# REVIEWS MANAGEMENT
# ============================================================================

@router.get("/reviews")
async def list_admin_reviews(
    product_id: Optional[int] = Query(None, description="Filter by product"),
    rating: Optional[int] = Query(None, ge=1, le=5, description="Filter by rating"),
    moderation_status: Optional[str] = Query(
        None,
        description="pending, approved, hidden",
    ),
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=100),
    admin: User = Depends(get_admin_user),
    session: AsyncSession = Depends(get_session),
):
    """List all reviews for admin management."""
    from models import Review

    verified_purchase_subq = (
        select(OrderItem.id)
        .join(Order, OrderItem.order_id == Order.id)
        .where(
            (OrderItem.product_id == Review.product_id)
            & (Order.user_id == Review.user_id)
            & (Order.status.in_(["CONFIRMED", "SHIPPED", "DELIVERED"]))
        )
        .correlate(Review)
        .exists()
    )

    stmt = (
        select(
            Review,
            Product.name.label("product_name"),
            Product.image_url.label("product_image"),
            User.first_name,
            User.last_name,
            User.email,
            verified_purchase_subq.label("is_verified_purchase"),
        )
        .join(Product, Review.product_id == Product.id)
        .join(User, Review.user_id == User.id)
    )

    if product_id:
        stmt = stmt.where(Review.product_id == product_id)
    if rating:
        stmt = stmt.where(Review.rating == rating)
    if moderation_status == "pending":
        stmt = stmt.where(Review.is_approved == False, Review.is_hidden == False)
    elif moderation_status == "approved":
        stmt = stmt.where(Review.is_approved == True, Review.is_hidden == False)
    elif moderation_status == "hidden":
        stmt = stmt.where(Review.is_hidden == True)

    offset = (page - 1) * limit
    stmt = stmt.order_by(Review.created_at.desc()).offset(offset).limit(limit)

    result = await session.execute(stmt)
    rows = result.all()

    return [
        {
            "id": review.id,
            "product_id": review.product_id,
            "product_name": product_name,
            "product_image": product_image,
            "user_name": f"{first_name} {last_name}",
            "user_email": email,
            "rating": review.rating,
            "title": review.title,
            "text": review.text,
            "comment": review.comment,
            "is_approved": review.is_approved,
            "is_hidden": review.is_hidden,
            "admin_reply": review.admin_reply,
            "is_verified_purchase": bool(is_verified_purchase),
            "created_at": review.created_at.isoformat() if review.created_at else None,
            "updated_at": review.updated_at.isoformat() if review.updated_at else None,
            "moderated_at": review.moderated_at.isoformat() if review.moderated_at else None,
        }
        for review, product_name, product_image, first_name, last_name, email, is_verified_purchase in rows
    ]


@router.patch("/reviews/{review_id}/moderate")
async def moderate_admin_review(
    payload: ReviewModerationUpdate,
    review_id: int = Path(...),
    admin: User = Depends(get_admin_user),
    session: AsyncSession = Depends(get_session),
):
    """Approve, hide, or reply to a review."""
    result = await session.execute(select(Review).where(Review.id == review_id))
    review = result.scalar_one_or_none()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")

    updates = payload.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No moderation fields provided")

    if "is_approved" in updates:
        review.is_approved = bool(updates["is_approved"])
    if "is_hidden" in updates:
        review.is_hidden = bool(updates["is_hidden"])
    if "admin_reply" in updates:
        review.admin_reply = updates["admin_reply"]

    review.moderated_by_user_id = admin.id
    review.moderated_at = datetime.now(timezone.utc)
    review.updated_at = datetime.now(timezone.utc)
    session.add(review)
    await session.commit()

    return {
        "detail": "Review moderation updated",
        "review_id": review.id,
        "is_approved": review.is_approved,
        "is_hidden": review.is_hidden,
        "admin_reply": review.admin_reply,
        "moderated_at": review.moderated_at.isoformat() if review.moderated_at else None,
    }


@router.delete("/reviews/{review_id}")
async def delete_admin_review(
    review_id: int = Path(...),
    admin: User = Depends(get_admin_user),
    session: AsyncSession = Depends(get_session),
):
    """Delete a review."""
    from models import Review

    result = await session.execute(select(Review).where(Review.id == review_id))
    review = result.scalar_one_or_none()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")

    await session.delete(review)
    await session.commit()
    return {"detail": "Review deleted", "review_id": review_id}
