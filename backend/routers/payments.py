"""
Payment Routes
Razorpay order creation and webhook handler
"""

import hashlib
import hmac
import json
import uuid

import razorpay
from fastapi import APIRouter, Depends, Request, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from config import settings
from database import get_session
from models import (
    User,
    Order,
    Payment,
    PaymentStatus,
    OrderStatus,
    RazorpayOrderRequest,
    PaymentVerifyRequest,
)

router = APIRouter(prefix="/payments", tags=["payments"])

# Detect if Razorpay keys are placeholder/unconfigured
_is_demo_mode = (
    not settings.RAZORPAY_KEY_ID
    or "xxxx" in settings.RAZORPAY_KEY_ID
    or not settings.RAZORPAY_KEY_SECRET
    or "xxxx" in settings.RAZORPAY_KEY_SECRET
)

if not _is_demo_mode:
    razorpay_client = razorpay.Client(
        auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET)
    )
else:
    razorpay_client = None


@router.post("/create-order")
async def create_razorpay_order(
    payload: RazorpayOrderRequest,
    session: AsyncSession = Depends(get_session),
):
    """Create a Razorpay order and store a pending Payment record"""
    # Create Razorpay order (amount must be in paise)
    if _is_demo_mode:
        # Demo mode: simulate Razorpay order
        razorpay_order = {
            "id": f"order_demo_{uuid.uuid4().hex[:16]}",
            "amount": int(payload.amount),
            "currency": payload.currency,
        }
    else:
        razorpay_order = razorpay_client.order.create({
            "amount": int(payload.amount),
            "currency": payload.currency,
            "notes": payload.notes or {},
        })

    # Find or create user by email
    result = await session.execute(
        select(User).where(User.email == payload.email)
    )
    user = result.scalar_one_or_none()
    if not user:
        import bcrypt as _bcrypt
        name_parts = payload.name.split(maxsplit=1)
        random_hash = _bcrypt.hashpw(uuid.uuid4().hex.encode("utf-8"), _bcrypt.gensalt()).decode("utf-8")
        user = User(
            email=payload.email,
            phone=payload.phone,
            first_name=name_parts[0],
            last_name=name_parts[1] if len(name_parts) > 1 else "",
            password_hash=random_hash,
        )
        session.add(user)
        await session.flush()

    # Create Order record
    order = Order(
        user_id=user.id,
        total_amount=payload.amount / 100,
        status=OrderStatus.PENDING,
        shipping_address=payload.shipping_address,
        pincode=payload.pincode,
        city=payload.city,
        state=payload.state,
    )
    session.add(order)
    await session.flush()

    # Create Payment record linked to the order
    payment = Payment(
        razorpay_order_id=razorpay_order["id"],
        order_id=order.id,
        amount=payload.amount / 100,  # Store in rupees
        currency=payload.currency,
        status=PaymentStatus.PENDING,
    )
    session.add(payment)
    await session.commit()

    return {
        "razorpay_order_id": razorpay_order["id"],
        "amount": razorpay_order["amount"],
        "currency": razorpay_order["currency"],
        "key_id": settings.RAZORPAY_KEY_ID,
        "demo": _is_demo_mode,
    }


@router.post("/webhook")
async def razorpay_webhook(
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    """
    Handle Razorpay webhook callbacks.
    CRITICAL: Raw body is read BEFORE parsing for signature verification.
    """
    # 1. Read raw body for signature verification
    body = await request.body()
    signature = request.headers.get("X-Razorpay-Signature", "")

    # 2. HMAC SHA256 signature verification (timing-safe)
    expected_signature = hmac.new(
        key=settings.RAZORPAY_WEBHOOK_SECRET.encode("utf-8"),
        msg=body,
        digestmod=hashlib.sha256,
    ).hexdigest()

    if not hmac.compare_digest(expected_signature, signature):
        raise HTTPException(status_code=400, detail="Invalid webhook signature")

    # 3. Parse payload and handle event
    payload = json.loads(body)
    event = payload.get("event", "")

    if event == "payment.captured":
        payment_entity = payload["payload"]["payment"]["entity"]
        razorpay_order_id = payment_entity["order_id"]
        razorpay_payment_id = payment_entity["id"]

        # Update Payment record
        result = await session.execute(
            select(Payment).where(Payment.razorpay_order_id == razorpay_order_id)
        )
        payment = result.scalar_one_or_none()

        if payment:
            payment.razorpay_payment_id = razorpay_payment_id
            payment.status = PaymentStatus.SUCCESS
            payment.method = payment_entity.get("method")
            payment.razorpay_signature = signature

            # Update linked Order status to CONFIRMED
            order_result = await session.execute(
                select(Order).where(Order.id == payment.order_id)
            )
            order = order_result.scalar_one_or_none()
            if order:
                order.status = OrderStatus.CONFIRMED

            await session.commit()

    # Always return 200 to prevent Razorpay retries for unhandled events
    return {"status": "ok"}


@router.post("/verify")
async def verify_payment(
    payload: PaymentVerifyRequest,
    session: AsyncSession = Depends(get_session),
):
    """
    Verify Razorpay payment signature after client-side checkout.
    Called by frontend after Razorpay handler fires.
    """
    # Demo mode: auto-verify
    if _is_demo_mode:
        result = await session.execute(
            select(Payment).where(
                Payment.razorpay_order_id == payload.razorpay_order_id
            )
        )
        payment = result.scalar_one_or_none()
        if payment:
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
    message = f"{payload.razorpay_order_id}|{payload.razorpay_payment_id}"
    expected_signature = hmac.new(
        key=settings.RAZORPAY_KEY_SECRET.encode("utf-8"),
        msg=message.encode("utf-8"),
        digestmod=hashlib.sha256,
    ).hexdigest()

    is_valid = hmac.compare_digest(expected_signature, payload.razorpay_signature)

    if not is_valid:
        raise HTTPException(status_code=400, detail="Invalid payment signature")

    # Update payment record
    result = await session.execute(
        select(Payment).where(
            Payment.razorpay_order_id == payload.razorpay_order_id
        )
    )
    payment = result.scalar_one_or_none()
    if payment:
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

    return {"verified": True}
