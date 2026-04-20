"""
Auth Routes
Signup, login, and current user endpoints with JWT
Includes rate limiting for signup and login endpoints.
"""

from datetime import datetime, timedelta, timezone
from collections import defaultdict
import threading
import logging

import bcrypt
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError, jwt
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from config import settings
from database import get_session
from models import User, SignupRequest, LoginRequest, UserRead

# Setup logging
logger = logging.getLogger(__name__)

# Simple in-memory rate limiter (5 requests per minute per IP/email)
# BUG FIX #7: Add threading.Lock() for thread safety
_request_tracker: dict[str, list[datetime]] = defaultdict(list)
_rate_limit_lock = threading.Lock()
MAX_REQUESTS_PER_MINUTE = 5

def _check_rate_limit(key: str) -> bool:
    """Check if request should be rate limited. Returns True if within limit."""
    with _rate_limit_lock:
        now = datetime.now(timezone.utc)
        one_minute_ago = now - timedelta(minutes=1)

        # Clean up old requests
        _request_tracker[key] = [
            req_time for req_time in _request_tracker[key]
            if req_time > one_minute_ago
        ]

        if len(_request_tracker[key]) >= MAX_REQUESTS_PER_MINUTE:
            return False

        _request_tracker[key].append(now)
        return True

router = APIRouter(prefix="/auth", tags=["auth"])

security = HTTPBearer()


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("utf-8"))


def create_access_token(user_id: int) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.JWT_EXPIRE_MINUTES)
    payload = {"sub": str(user_id), "exp": expire}
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    session: AsyncSession = Depends(get_session),
) -> User:
    token = credentials.credentials
    try:
        payload = jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
        user_id = int(payload["sub"])
    except JWTError as e:
        # BUG FIX #13: Add logging for JWT errors
        logger.error(f"JWT decode error: {str(e)}")
        raise HTTPException(status_code=401, detail="Invalid token")
    except (KeyError, ValueError) as e:
        # BUG FIX #13: Add logging for missing or invalid user_id
        logger.error(f"Token validation error: {str(e)}")
        raise HTTPException(status_code=401, detail="Invalid token")

    result = await session.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        logger.warning(f"User not found for ID: {user_id}")
        raise HTTPException(status_code=401, detail="User not found")
    return user


async def get_admin_user(user: User = Depends(get_current_user)) -> User:
    """Dependency: ensures the current user is an admin."""
    if not user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )
    return user


@router.post("/signup")
async def signup(
    payload: SignupRequest,
    session: AsyncSession = Depends(get_session),
):
    # Rate limit by email address
    if not _check_rate_limit(f"signup:{payload.email}"):
        raise HTTPException(
            status_code=429,
            detail="Too many signup attempts. Please try again later."
        )

    # Check if email already exists
    result = await session.execute(select(User).where(User.email == payload.email))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(
        email=payload.email,
        phone=payload.phone,
        first_name=payload.first_name,
        last_name=payload.last_name,
        password_hash=hash_password(payload.password),
    )
    session.add(user)
    await session.commit()
    await session.refresh(user)

    token = create_access_token(user.id)
    return {
        "token": token,
        "user": UserRead.model_validate(user).model_dump(),
    }


@router.post("/login")
async def login(
    payload: LoginRequest,
    session: AsyncSession = Depends(get_session),
):
    # Rate limit by email address
    if not _check_rate_limit(f"login:{payload.email}"):
        raise HTTPException(
            status_code=429,
            detail="Too many login attempts. Please try again later."
        )

    result = await session.execute(select(User).where(User.email == payload.email))
    user = result.scalar_one_or_none()

    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token(user.id)
    return {
        "token": token,
        "user": UserRead.model_validate(user).model_dump(),
    }


@router.get("/me")
async def get_me(user: User = Depends(get_current_user)):
    return UserRead.model_validate(user).model_dump()
