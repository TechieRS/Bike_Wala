"""
Cart Routes
CRUD operations for user shopping cart (server-synced)
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from sqlmodel import select

from database import get_session
from models import CartItem, Product, CartItemRequest, CartItemRead
from routers.auth import get_current_user, User

router = APIRouter(prefix="/cart", tags=["cart"])


@router.get("")
async def get_cart(
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    """Get all cart items for authenticated user"""
    result = await session.execute(
        select(CartItem)
        .where(CartItem.user_id == user.id)
        .options(selectinload(CartItem.product))
    )
    cart_items = result.scalars().all()

    items = []
    for ci in cart_items:
        items.append(CartItemRead(
            id=ci.id,
            product_id=ci.product_id,
            product_name=ci.product.name,
            product_price=ci.product.price,
            product_image=ci.product.thumbnail_url or ci.product.image_url,
            quantity=ci.quantity,
        ))

    return {"items": [i.model_dump() for i in items]}


@router.post("")
async def add_to_cart(
    payload: CartItemRequest,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    """Add item to cart or update quantity if exists"""
    # Verify product exists
    prod = await session.execute(
        select(Product).where(Product.id == payload.product_id)
    )
    if not prod.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Product not found")

    # Check if already in cart
    result = await session.execute(
        select(CartItem).where(
            CartItem.user_id == user.id,
            CartItem.product_id == payload.product_id,
        )
    )
    existing = result.scalar_one_or_none()

    if existing:
        existing.quantity += payload.quantity
    else:
        item = CartItem(
            user_id=user.id,
            product_id=payload.product_id,
            quantity=payload.quantity,
        )
        session.add(item)

    await session.commit()
    return {"status": "ok"}


@router.put("/{product_id}")
async def update_cart_item(
    product_id: int,
    payload: CartItemRequest,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    """Update quantity for a cart item"""
    result = await session.execute(
        select(CartItem).where(
            CartItem.user_id == user.id,
            CartItem.product_id == product_id,
        )
    )
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not in cart")

    if payload.quantity <= 0:
        await session.delete(item)
    else:
        item.quantity = payload.quantity

    await session.commit()
    return {"status": "ok"}


@router.delete("/{product_id}")
async def remove_from_cart(
    product_id: int,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    """Remove item from cart"""
    result = await session.execute(
        select(CartItem).where(
            CartItem.user_id == user.id,
            CartItem.product_id == product_id,
        )
    )
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not in cart")

    await session.delete(item)
    await session.commit()
    return {"status": "ok"}


@router.delete("")
async def clear_cart(
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    """Remove all items from cart"""
    result = await session.execute(
        select(CartItem).where(CartItem.user_id == user.id)
    )
    items = result.scalars().all()
    for item in items:
        await session.delete(item)
    await session.commit()
    return {"status": "ok"}
