"""
Review Routes
Endpoints for product reviews and ratings.
Public read, authenticated write.
"""

from fastapi import APIRouter, Depends, HTTPException, Path
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import func
from sqlmodel import select

from database import get_session
from models import (
    Review, Product, User,
    ReviewCreate, ReviewRead, ReviewStats,
)
from routers.auth import get_current_user

router = APIRouter(prefix="/reviews", tags=["reviews"])


@router.get("/{product_id}")
async def get_product_reviews(
    product_id: int = Path(..., description="Product ID"),
    session: AsyncSession = Depends(get_session),
):
    """Get all reviews for a product with aggregate stats"""
    # Verify product exists
    product = await session.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    # Fetch reviews with user info
    result = await session.execute(
        select(Review, User.first_name, User.last_name)
        .join(User, Review.user_id == User.id)
        .where(Review.product_id == product_id)
        .order_by(Review.created_at.desc())
    )
    rows = result.all()

    reviews = []
    for review, first_name, last_name in rows:
        reviews.append(ReviewRead(
            id=review.id,
            rating=review.rating,
            title=review.title,
            comment=review.comment,
            user_name=f"{first_name} {last_name}",
            created_at=review.created_at,
        ))

    # Calculate stats
    total_count = len(reviews)
    avg_rating = 0.0
    distribution = {5: 0, 4: 0, 3: 0, 2: 0, 1: 0}

    if total_count > 0:
        avg_rating = round(sum(r.rating for r in reviews) / total_count, 1)
        for r in reviews:
            distribution[r.rating] = distribution.get(r.rating, 0) + 1

    stats = ReviewStats(
        avg_rating=avg_rating,
        total_count=total_count,
        distribution=distribution,
    )

    return {"reviews": reviews, "stats": stats}


@router.post("/{product_id}", response_model=ReviewRead)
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

    review = Review(
        product_id=product_id,
        user_id=user.id,
        rating=payload.rating,
        title=payload.title,
        comment=payload.comment,
    )
    session.add(review)
    await session.commit()
    await session.refresh(review)

    return ReviewRead(
        id=review.id,
        rating=review.rating,
        title=review.title,
        comment=review.comment,
        user_name=f"{user.first_name} {user.last_name}",
        created_at=review.created_at,
    )
