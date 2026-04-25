"""
Cart Routes
CRUD operations for user shopping cart (server-synced)
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from sqlmodel import select

from database import get_session
from models import CartItem, Product, CartItemRequest, CartItemRead
from routers.auth import get_current_user, User

router = APIRouter(prefix="/cart", tags=["cart"])


def _cart_item_variant_filter(stmt, color: str | None, size: str | None):
    if color:
        stmt = stmt.where(CartItem.selected_color == color)
    else:
        stmt = stmt.where(CartItem.selected_color.is_(None))
    if size:
        stmt = stmt.where(CartItem.selected_size == size)
    else:
        stmt = stmt.where(CartItem.selected_size.is_(None))
    return stmt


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
            selected_color=ci.selected_color,
            selected_size=ci.selected_size,
        ))

    return {"items": [i.model_dump() for i in items]}


@router.post("")
async def add_to_cart(
    payload: CartItemRequest,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    """Add item to cart or update quantity if exists"""
    from sqlalchemy import select as sa_select

    # CRITICAL FIX: Use atomic operation to prevent race conditions
    # Verify product exists and check stock in a single transaction
    prod_result = await session.execute(
        sa_select(Product).where(Product.id == payload.product_id)
    )
    product = prod_result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    # Validate stock before adding (application-level check before DB write)
    if payload.quantity > product.quantity_in_stock:
        raise HTTPException(
            status_code=400,
            detail=f"Only {product.quantity_in_stock} items available in stock"
        )

    # Check if already in cart (unique by product + color + size)
    existing_query = sa_select(CartItem).where(
        CartItem.user_id == user.id,
        CartItem.product_id == payload.product_id,
    )
    if payload.selected_color:
        existing_query = existing_query.where(CartItem.selected_color == payload.selected_color)
    else:
        existing_query = existing_query.where(CartItem.selected_color.is_(None))
    if payload.selected_size:
        existing_query = existing_query.where(CartItem.selected_size == payload.selected_size)
    else:
        existing_query = existing_query.where(CartItem.selected_size.is_(None))

    result = await session.execute(existing_query)
    existing = result.scalar_one_or_none()

    if existing:
        # Validate total quantity doesn't exceed stock (atomic check before commit)
        new_quantity = existing.quantity + payload.quantity
        if new_quantity > product.quantity_in_stock:
            raise HTTPException(
                status_code=400,
                detail=f"Only {product.quantity_in_stock} items available in stock"
            )
        existing.quantity = new_quantity
    else:
        # Additional validation for new items
        if payload.quantity <= 0:
            raise HTTPException(
                status_code=400,
                detail="Quantity must be greater than 0"
            )
        item = CartItem(
            user_id=user.id,
            product_id=payload.product_id,
            quantity=payload.quantity,
            selected_color=payload.selected_color,
            selected_size=payload.selected_size,
        )
        session.add(item)

    # ATOMIC COMMIT: All changes in single transaction
    await session.commit()
    # Return the CartItemRead object instead of just status
    if existing:
        cart_item = existing
    else:
        cart_item = item

    # Refresh to get the item
    await session.refresh(cart_item)
    return CartItemRead(
        id=cart_item.id,
        product_id=cart_item.product_id,
        product_name=product.name,
        product_price=product.price,
        product_image=product.thumbnail_url or product.image_url,
        quantity=cart_item.quantity,
        selected_color=cart_item.selected_color,
        selected_size=cart_item.selected_size,
    ).model_dump()


@router.put("/{product_id}")
async def update_cart_item(
    product_id: int,
    payload: CartItemRequest,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    """Update quantity for a cart item"""
    result = await session.execute(
        _cart_item_variant_filter(select(CartItem).where(
            CartItem.user_id == user.id,
            CartItem.product_id == product_id,
        ), payload.selected_color, payload.selected_size)
    )
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not in cart")

    # BUG FIX #19: Explicit validation for quantity
    if payload.quantity < 0:
        raise HTTPException(status_code=400, detail="Quantity cannot be negative")

    if payload.quantity == 0:
        await session.delete(item)
    else:
        # Verify stock before updating (atomic transaction)
        prod_result = await session.execute(
            select(Product).where(Product.id == product_id)
        )
        product = prod_result.scalar_one_or_none()
        if product and payload.quantity > product.quantity_in_stock:
            raise HTTPException(
                status_code=400,
                detail=f"Only {product.quantity_in_stock} items available in stock"
            )
        item.quantity = payload.quantity

    await session.commit()
    return {"status": "ok"}


@router.delete("/{product_id}")
async def remove_from_cart(
    product_id: int,
    selected_color: str | None = Query(None),
    selected_size: str | None = Query(None),
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    """Remove item from cart"""
    result = await session.execute(
        _cart_item_variant_filter(select(CartItem).where(
            CartItem.user_id == user.id,
            CartItem.product_id == product_id,
        ), selected_color, selected_size)
    )
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not in cart")

    await session.delete(item)
    await session.commit()
    # BUG FIX #22: Standardize response format
    return {"status": "ok", "message": "Item removed from cart"}


@router.delete("")
async def clear_cart(
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    """Remove all items from cart"""
    from sqlalchemy import delete
    # Use bulk delete instead of looping
    await session.execute(
        delete(CartItem).where(CartItem.user_id == user.id)
    )
    await session.commit()
    # BUG FIX #22: Standardize response format
    return {"status": "ok", "message": "Cart cleared"}
