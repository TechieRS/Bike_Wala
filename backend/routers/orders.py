"""
Order Routes
Endpoints for viewing order history and order details.
Requires authentication.
"""

from fastapi import APIRouter, Depends, HTTPException, Path
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from sqlmodel import select

from database import get_session
from models import (
    Order, OrderItem, Payment, User,
    OrderRead, OrderDetailRead, OrderItemRead, PaymentRead,
)
from routers.auth import get_current_user

router = APIRouter(prefix="/orders", tags=["orders"])


@router.get("", response_model=list[OrderRead])
async def get_orders(
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    """List all orders for the current user, newest first"""
    result = await session.execute(
        select(Order)
        .where(Order.user_id == user.id)
        .options(selectinload(Order.items))
        .order_by(Order.created_at.desc())
    )
    orders = result.scalars().all()

    return [
        OrderRead(
            id=order.id,
            order_id=order.order_id,
            total_amount=order.total_amount,
            status=order.status.value if hasattr(order.status, 'value') else str(order.status),
            item_count=len(order.items),
            created_at=order.created_at,
        )
        for order in orders
    ]


@router.get("/{order_id}", response_model=OrderDetailRead)
async def get_order_detail(
    order_id: str = Path(..., description="Order UUID"),
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    """Get full order detail including items and payment"""
    result = await session.execute(
        select(Order)
        .where(Order.order_id == order_id, Order.user_id == user.id)
        .options(
            selectinload(Order.items).selectinload(OrderItem.product),
            selectinload(Order.payment),
        )
    )
    order = result.scalar_one_or_none()

    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    # Build order items
    items = []
    for item in order.items:
        items.append(OrderItemRead(
            id=item.id,
            product_id=item.product_id,
            product_name=item.product.name if item.product else "Unknown Product",
            product_image=(item.product.thumbnail_url or item.product.image_url) if item.product else None,
            quantity=item.quantity,
            unit_price=item.unit_price,
            total_price=item.total_price,
            selected_color=item.selected_color,
            selected_size=item.selected_size,
        ))

    # Build payment info
    payment_info = None
    if order.payment:
        payment_info = PaymentRead(
            status=order.payment.status.value if hasattr(order.payment.status, 'value') else str(order.payment.status),
            method=order.payment.method,
            razorpay_payment_id=order.payment.razorpay_payment_id,
            created_at=order.payment.created_at,
        )

    return OrderDetailRead(
        id=order.id,
        order_id=order.order_id,
        total_amount=order.total_amount,
        tax_amount=order.tax_amount,
        shipping_amount=order.shipping_amount,
        discount_amount=order.discount_amount,
        status=order.status.value if hasattr(order.status, 'value') else str(order.status),
        shipping_address=order.shipping_address,
        pincode=order.pincode,
        city=order.city,
        state=order.state,
        created_at=order.created_at,
        items=items,
        payment=payment_info,
    )
