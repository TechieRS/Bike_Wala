"""
Payment Routes
Razorpay order creation, verification, and webhook handler.
Requires authentication. Creates OrderItems from user's cart.
Server-side price validation (never trusts client amount).
"""

import hashlib
import hmac
import json
import os
import uuid
import logging
from decimal import Decimal, ROUND_HALF_UP

import razorpay
from fastapi import APIRouter, Depends, Request, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from sqlmodel import select

from config import settings
from database import get_session
from models import (
    User,
    Order,
    OrderItem,
    Payment,
    CartItem,
    PaymentStatus,
    OrderStatus,
    PaymentVerifyRequest,
)
from routers.auth import get_current_user

# BUG FIX #24: Add logging for payment operations
logger = logging.getLogger(__name__)

router = APIRouter(prefix="/payments", tags=["payments"])

FREE_SHIPPING_THRESHOLD = Decimal("999")
STANDARD_SHIPPING_AMOUNT = Decimal("79")


def _shipping_for_subtotal(subtotal: Decimal) -> Decimal:
    return Decimal("0") if subtotal >= FREE_SHIPPING_THRESHOLD else STANDARD_SHIPPING_AMOUNT


def _to_paise(amount: Decimal) -> int:
    return int((amount * Decimal("100")).quantize(Decimal("1"), rounding=ROUND_HALF_UP))

# Detect if Razorpay keys are placeholder/unconfigured
_is_demo_mode = (
    not settings.RAZORPAY_KEY_ID
    or "xxxx" in settings.RAZORPAY_KEY_ID
    or not settings.RAZORPAY_KEY_SECRET
    or "xxxx" in settings.RAZORPAY_KEY_SECRET
)

# CRITICAL: Block demo mode in production
if _is_demo_mode and os.getenv("ENVIRONMENT") == "production":
    raise RuntimeError(
        "FATAL: Demo mode cannot be enabled in production. "
        "Configure valid RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET."
    )

if not _is_demo_mode:
    razorpay_client = razorpay.Client(
        auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET)
    )
else:
    razorpay_client = None


class CheckoutRequest(BaseModel):
    """Shipping info for the order. Price is calculated server-side from cart."""
    shipping_address: str
    pincode: str
    city: str
    state: str


@router.post("/create-order")
async def create_razorpay_order(
    payload: CheckoutRequest,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    """
    Create a Razorpay order from the authenticated user's cart.
    Calculates total from actual product prices (server-side).
    Creates Order + OrderItems. Clears the cart.
    """
    # 1. Get user's cart items with product data
    result = await session.execute(
        select(CartItem)
        .where(CartItem.user_id == user.id)
        .options(selectinload(CartItem.product))
    )
    cart_items = result.scalars().all()

    if not cart_items:
        raise HTTPException(status_code=400, detail="Cart is empty")

    # 2. Calculate total from actual product prices (server-side validation)
    subtotal = Decimal("0")
    for item in cart_items:
        # BUG FIX #9: Add explicit null checks before accessing product properties
        if not item.product:
            raise HTTPException(
                status_code=400,
                detail=f"Product #{item.product_id} is no longer available",
            )
        if not item.product.is_active:
            raise HTTPException(
                status_code=400,
                detail=f"Product #{item.product_id} is no longer available",
            )
        if item.product.price is None:
            raise HTTPException(
                status_code=400,
                detail=f"Product #{item.product_id} has invalid price",
            )
        if item.quantity > item.product.quantity_in_stock:
            raise HTTPException(
                status_code=400,
                detail=f"'{item.product.name}' only has {item.product.quantity_in_stock} in stock",
            )
        subtotal += Decimal(str(item.product.price)) * Decimal(str(item.quantity))

    shipping_amount = _shipping_for_subtotal(subtotal)
    total_amount = subtotal + shipping_amount
    amount_paise = _to_paise(total_amount)

    # 3. Create Razorpay order
    if _is_demo_mode:
        razorpay_order = {
            "id": f"order_demo_{uuid.uuid4().hex[:16]}",
            "amount": amount_paise,
            "currency": "INR",
        }
    else:
        razorpay_order = razorpay_client.order.create({
            "amount": amount_paise,
            "currency": "INR",
            "notes": {
                "user_id": str(user.id),
                "items": len(cart_items),
                "subtotal": str(subtotal),
                "shipping": str(shipping_amount),
            },
        })

    # 4. Create Order record
    order = Order(
        user_id=user.id,
        total_amount=float(total_amount),
        shipping_amount=float(shipping_amount),
        status=OrderStatus.PENDING,
        shipping_address=payload.shipping_address,
        pincode=payload.pincode,
        city=payload.city,
        state=payload.state,
    )
    session.add(order)
    await session.flush()

    # 5. Create OrderItem records from cart AND decrement stock
    for item in cart_items:
        order_item = OrderItem(
            order_id=order.id,
            product_id=item.product_id,
            quantity=item.quantity,
            unit_price=item.product.price,
            total_price=item.product.price * item.quantity,
            selected_color=item.selected_color,
            selected_size=item.selected_size,
        )
        session.add(order_item)

        # CRITICAL FIX: Decrement stock when order is created
        item.product.quantity_in_stock -= item.quantity

    # 6. Create Payment record
    payment = Payment(
        razorpay_order_id=razorpay_order["id"],
        order_id=order.id,
        amount=float(total_amount),
        currency="INR",
        status=PaymentStatus.PENDING,
    )
    session.add(payment)

    # 7. Clear the user's cart
    for item in cart_items:
        await session.delete(item)

    # ATOMIC COMMIT: All changes in single transaction to prevent race conditions
    await session.commit()

    # BUG FIX #24: Log successful order creation
    logger.info(f"Order created: order_id={order.id}, user_id={user.id}, amount={total_amount}, razorpay_order_id={razorpay_order['id']}")

    return {
        "razorpay_order_id": razorpay_order["id"],
        "amount": razorpay_order["amount"],
        "currency": razorpay_order.get("currency", "INR"),
        "key_id": settings.RAZORPAY_KEY_ID,
        "demo": _is_demo_mode,
    }


@router.post("/webhook")
async def razorpay_webhook(
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    """Handle Razorpay webhook callbacks."""
    if _is_demo_mode:
        return {"status": "ok", "demo": True}

    body = await request.body()
    signature = request.headers.get("X-Razorpay-Signature", "")

    # Webhook signature verification uses RAZORPAY_WEBHOOK_SECRET (different from KEY_SECRET)
    # Signed over raw request body
    expected_signature = hmac.new(
        key=settings.RAZORPAY_WEBHOOK_SECRET.encode("utf-8"),
        msg=body,
        digestmod=hashlib.sha256,
    ).hexdigest()

    if not hmac.compare_digest(expected_signature, signature):
        raise HTTPException(status_code=400, detail="Invalid webhook signature")

    payload = json.loads(body)
    event = payload.get("event", "")

    if event == "payment.captured":
        # BUG FIX #3: Use safe dictionary access with .get() instead of direct key access
        payload_data = payload.get("payload", {})
        payment_data = payload_data.get("payment", {})
        payment_entity = payment_data.get("entity", {})

        # Safely extract fields with fallbacks
        razorpay_order_id = payment_entity.get("order_id")
        razorpay_payment_id = payment_entity.get("id")

        # Validate required fields exist
        if not razorpay_order_id or not razorpay_payment_id:
            raise HTTPException(status_code=400, detail="Invalid payment entity data")

        result = await session.execute(
            select(Payment).where(Payment.razorpay_order_id == razorpay_order_id)
        )
        payment = result.scalar_one_or_none()

        if payment:
            # IDEMPOTENCY CHECK: Skip if already processed
            if payment.status == PaymentStatus.SUCCESS:
                logger.info(f"Webhook already processed for order: {razorpay_order_id}")
                return {"status": "ok", "already_processed": True}

            payment.razorpay_payment_id = razorpay_payment_id
            payment.status = PaymentStatus.SUCCESS
            payment.method = payment_entity.get("method")
            payment.razorpay_signature = signature

            order_result = await session.execute(
                select(Order).where(Order.id == payment.order_id)
            )
            order = order_result.scalar_one_or_none()
            if order:
                order.status = OrderStatus.CONFIRMED

            await session.commit()
            # BUG FIX #24: Log successful payment
            logger.info(f"Payment captured: razorpay_payment_id={razorpay_payment_id}, razorpay_order_id={razorpay_order_id}")
        else:
            # BUG FIX #24: Log warning for missing payment record
            logger.warning(f"Payment record not found for order: {razorpay_order_id}")

    return {"status": "ok"}


@router.post("/verify")
async def verify_payment(
    payload: PaymentVerifyRequest,
    user: User = Depends(get_current_user),  # SECURITY FIX: Require authentication
    session: AsyncSession = Depends(get_session),
):
    """Verify Razorpay payment signature after client-side checkout."""
    # Find the payment record with order for user validation
    result = await session.execute(
        select(Payment)
        .where(Payment.razorpay_order_id == payload.razorpay_order_id)
        .options(selectinload(Payment.order))
    )
    payment = result.scalar_one_or_none()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment record not found")

    # SECURITY: Verify the payment belongs to the authenticated user
    if payment.order and payment.order.user_id != user.id:
        logger.warning(f"User {user.id} attempted to verify payment for user {payment.order.user_id}")
        raise HTTPException(status_code=403, detail="Not authorized to verify this payment")

    # IDEMPOTENCY: If already verified, return success without re-processing
    if payment.status == PaymentStatus.SUCCESS:
        logger.info(f"Payment already verified for order: {payload.razorpay_order_id}")
        return {"verified": True, "already_verified": True}

    # Demo mode: auto-verify
    if _is_demo_mode:
        payment.status = PaymentStatus.SUCCESS
        payment.razorpay_payment_id = payload.razorpay_payment_id
        order_result = await session.execute(
            select(Order).where(Order.id == payment.order_id)
        )
        order = order_result.scalar_one_or_none()
        if order:
            order.status = OrderStatus.CONFIRMED
        await session.commit()
        return {"verified": True, "demo": True}

    # Real mode: HMAC signature verification
    # Format: order_id|payment_id, signed with RAZORPAY_KEY_SECRET using SHA256
    message = f"{payload.razorpay_order_id}|{payload.razorpay_payment_id}"
    expected_signature = hmac.new(
        key=settings.RAZORPAY_KEY_SECRET.encode("utf-8"),
        msg=message.encode("utf-8"),
        digestmod=hashlib.sha256,
    ).hexdigest()

    is_valid = hmac.compare_digest(expected_signature, payload.razorpay_signature)

    if not is_valid:
        payment.status = PaymentStatus.FAILED
        await session.commit()
        # BUG FIX #24: Log failed payment verification
        logger.warning(f"Payment verification failed for order: {payload.razorpay_order_id}")
        raise HTTPException(status_code=400, detail="Invalid payment signature")

    payment.razorpay_payment_id = payload.razorpay_payment_id
    payment.razorpay_signature = payload.razorpay_signature
    payment.status = PaymentStatus.SUCCESS

    order_result = await session.execute(
        select(Order).where(Order.id == payment.order_id)
    )
    order = order_result.scalar_one_or_none()
    if order:
        order.status = OrderStatus.CONFIRMED

    await session.commit()
    # BUG FIX #24: Log successful payment verification
    logger.info(f"Payment verified: razorpay_payment_id={payload.razorpay_payment_id}, razorpay_order_id={payload.razorpay_order_id}")

    return {"verified": True}
