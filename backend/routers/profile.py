"""
Profile Routes
Endpoints for managing user profile and default shipping address.
Requires authentication.
"""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_session
from models import User, ProfileRead, ProfileUpdate, AddressUpdate
from routers.auth import get_current_user

router = APIRouter(prefix="/profile", tags=["profile"])


@router.get("", response_model=ProfileRead)
async def get_profile(
    user: User = Depends(get_current_user),
):
    """Get current user profile with saved address"""
    return ProfileRead.model_validate(user)


@router.put("")
async def update_profile(
    payload: ProfileUpdate,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    """Update user profile fields"""
    if payload.first_name is not None:
        user.first_name = payload.first_name
    if payload.last_name is not None:
        user.last_name = payload.last_name
    if payload.phone is not None:
        user.phone = payload.phone

    user.updated_at = datetime.now(timezone.utc)
    session.add(user)
    await session.commit()
    await session.refresh(user)

    return ProfileRead.model_validate(user).model_dump()


@router.put("/address")
async def update_address(
    payload: AddressUpdate,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    """Save or update default shipping address"""
    user.default_address = payload.address
    user.default_pincode = payload.pincode
    user.default_city = payload.city
    user.default_state = payload.state
    user.updated_at = datetime.now(timezone.utc)

    session.add(user)
    await session.commit()
    await session.refresh(user)

    return ProfileRead.model_validate(user).model_dump()
