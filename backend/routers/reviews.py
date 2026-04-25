"""
Review Routes
Endpoints for product reviews and ratings.
Public read, authenticated write.
Enhanced with verified purchase badges and pagination.
"""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Path, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import func, exists, and_
from sqlmodel import select

from database import get_session
from models import (
    Review, Product, User, Order, OrderItem,
    ReviewCreate, ReviewRead, ReviewStats,
)
from routers.auth import get_current_user

router = APIRouter(prefix="/reviews", tags=["reviews"])


@router.get("/{product_id}")
async def get_product_reviews(
    product_id: int = Path(..., description="Product ID"),
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(20, ge=1, le=50, description="Reviews per page"),
    session: AsyncSession = Depends(get_session),
):
    """Get reviews for a product with aggregate stats and pagination"""
    # Verify product exists
    product = await session.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    # Build a subquery to check verified purchases
    verified_purchase_subq = (
        select(OrderItem.id)
        .join(Order, OrderItem.order_id == Order.id)
        .where(
            and_(
                OrderItem.product_id == product_id,
                Order.user_id == Review.user_id,
                Order.status.in_(["CONFIRMED", "SHIPPED", "DELIVERED"]),
            )
        )
        .correlate(Review)
        .exists()
    )

    # Fetch reviews with user info + verified purchase flag
    offset = (page - 1) * limit
    result = await session.execute(
        select(
            Review,
            User.first_name,
            User.last_name,
            verified_purchase_subq.label("is_verified"),
        )
        .join(User, Review.user_id == User.id)
        .where(Review.product_id == product_id)
        .order_by(Review.created_at.desc())
        .offset(offset)
        .limit(limit)
    )
    rows = result.all()

    reviews = []
    for review, first_name, last_name, is_verified in rows:
        reviews.append({
            "id": review.id,
            "rating": review.rating,
            "title": review.title,
            "text": review.text,
            "comment": review.comment,
            "is_approved": review.is_approved,
            "is_hidden": review.is_hidden,
            "admin_reply": review.admin_reply,
            "user_name": f"{first_name} {last_name}",
            "is_verified_purchase": bool(is_verified),
            "created_at": review.created_at.isoformat(),
        })

    # Calculate stats (over ALL reviews, not just current page)
    stats_result = await session.execute(
        select(
            func.count(Review.id).label("total"),
            func.avg(Review.rating).label("avg"),
        ).where(Review.product_id == product_id)
    )
    stats_row = stats_result.one()
    total_count = stats_row.total or 0
    avg_rating = round(float(stats_row.avg or 0), 1)

    # Distribution
    dist_result = await session.execute(
        select(Review.rating, func.count(Review.id))
        .where(Review.product_id == product_id)
        .group_by(Review.rating)
    )
    distribution = {5: 0, 4: 0, 3: 0, 2: 0, 1: 0}
    for rating, count in dist_result.all():
        distribution[rating] = count

    stats = {
        "avg_rating": avg_rating,
        "total_count": total_count,
        "distribution": distribution,
    }

    return {
        "reviews": reviews,
        "stats": stats,
        "page": page,
        "limit": limit,
        "total_pages": max(1, (total_count + limit - 1) // limit),
    }


@router.post("/{product_id}")
async def create_review(
    payload: ReviewCreate,
    product_id: int = Path(..., description="Product ID"),
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    """Create a review for a product (one per user per product)"""
    # Verify product exists
    product = await session.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    # Check if user already reviewed this product
    existing = await session.execute(
        select(Review).where(
            Review.product_id == product_id,
            Review.user_id == user.id,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="You have already reviewed this product")

    # Check if this is a verified purchase
    has_purchased = await session.execute(
        select(OrderItem.id)
        .join(Order, OrderItem.order_id == Order.id)
        .where(
            and_(
                OrderItem.product_id == product_id,
                Order.user_id == user.id,
                Order.status.in_(["CONFIRMED", "SHIPPED", "DELIVERED"]),
            )
        )
        .limit(1)
    )
    is_verified = has_purchased.scalar_one_or_none() is not None

    review = Review(
        product_id=product_id,
        user_id=user.id,
        rating=payload.rating,
        title=payload.title,
        text=payload.text,
        comment=payload.comment,
    )
    session.add(review)
    await session.commit()
    await session.refresh(review)

    return {
        "id": review.id,
        "rating": review.rating,
        "title": review.title,
        "text": review.text,
        "comment": review.comment,
        "user_name": f"{user.first_name} {user.last_name}",
        "is_verified_purchase": is_verified,
        "created_at": review.created_at.isoformat(),
    }
