"""
SQLModel Database Schema for E-commerce Platform
Integrates Pydantic validation with SQLAlchemy ORM
"""

from datetime import datetime, timezone
from typing import Optional, List
from enum import Enum
import uuid
import re

from sqlmodel import SQLModel, Field, Relationship, Column, String
from sqlalchemy import Enum as SQLEnum
from pydantic import field_validator


# ============================================================================
# ENUMS
# ============================================================================

class PaymentStatus(str, Enum):
    PENDING = "PENDING"
    SUCCESS = "SUCCESS"
    FAILED = "FAILED"
    CANCELLED = "CANCELLED"


class OrderStatus(str, Enum):
    PENDING = "PENDING"
    CONFIRMED = "CONFIRMED"
    SHIPPED = "SHIPPED"
    DELIVERED = "DELIVERED"
    CANCELLED = "CANCELLED"


# ============================================================================
# USER MODEL
# ============================================================================

class User(SQLModel, table=True):
    """User model for registration and order tracking"""
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: str = Field(default_factory=lambda: str(uuid.uuid4()), unique=True, index=True)
    email: str = Field(unique=True, index=True, max_length=255)
    phone: str = Field(max_length=20, index=True)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    password_hash: str = Field(max_length=255)

    # BUG FIX #10: Replace deprecated datetime.utcnow() with datetime.now(timezone.utc)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    # Relationships
    orders: List["Order"] = Relationship(back_populates="user", cascade_delete=True)
    cart_items: List["CartItem"] = Relationship(back_populates="user", cascade_delete=True)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        """Validate email format"""
        email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(email_pattern, v):
            raise ValueError("Invalid email format")
        return v

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        """Validate Indian phone number (10 digits)"""
        phone_pattern = r"^[6-9]\d{9}$"
        if not re.match(phone_pattern, v):
            raise ValueError("Invalid Indian phone number. Must be 10 digits starting with 6-9")
        return v


# ============================================================================
# CART MODEL
# ============================================================================

class CartItem(SQLModel, table=True):
    """User's shopping cart item (server-synced)"""
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", index=True)
    product_id: int = Field(foreign_key="product.id", index=True)
    quantity: int = Field(default=1, ge=1)

    user: "User" = Relationship(back_populates="cart_items")
    product: "Product" = Relationship()


# ============================================================================
# VEHICLE & PRODUCT MODELS
# ============================================================================

class Brand(SQLModel, table=True):
    """Vehicle brand (e.g., Honda, Bajaj, Hero)"""
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(unique=True, index=True, max_length=100)
    logo_url: Optional[str] = Field(default=None, max_length=500)

    vehicle_models: List["VehicleModel"] = Relationship(back_populates="brand", cascade_delete=True)


class ProductVehicleModel(SQLModel, table=True):
    """Association table: Product to VehicleModel (many-to-many)"""
    id: Optional[int] = Field(default=None, primary_key=True)
    product_id: int = Field(foreign_key="product.id", index=True)
    vehicle_model_id: int = Field(foreign_key="vehiclemodel.id", index=True)


class VehicleModel(SQLModel, table=True):
    """Vehicle model linked to a brand"""
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(max_length=150, index=True)
    year: int = Field(ge=1900, le=2100)  # Validation: year between 1900-2100
    brand_id: int = Field(foreign_key="brand.id", index=True)

    brand: Brand = Relationship(back_populates="vehicle_models")
    products: List["Product"] = Relationship(
        back_populates="vehicle_models",
        link_model=ProductVehicleModel,
    )


class Product(SQLModel, table=True):
    """Product (spare parts, accessories)"""
    id: Optional[int] = Field(default=None, primary_key=True)
    product_id: str = Field(default_factory=lambda: str(uuid.uuid4()), unique=True, index=True)
    name: str = Field(max_length=255, index=True)
    description: Optional[str] = Field(default=None, max_length=2000)
    price: float = Field(gt=0)  # Price must be positive
    quantity_in_stock: int = Field(default=0, ge=0)

    # Image URLs (comma-separated or JSON in production)
    image_url: Optional[str] = Field(default=None, max_length=500)
    thumbnail_url: Optional[str] = Field(default=None, max_length=500)

    category: str = Field(max_length=100, index=True)  # e.g., "Engine Parts", "Accessories"
    sku: str = Field(unique=True, index=True, max_length=50)

    is_active: bool = Field(default=True, index=True)
    # BUG FIX #10: Replace deprecated datetime.utcnow() with datetime.now(timezone.utc)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    # Relationships
    vehicle_models: List["VehicleModel"] = Relationship(
        back_populates="products",
        link_model=ProductVehicleModel
    )
    order_items: List["OrderItem"] = Relationship(back_populates="product", cascade_delete=True)


# ============================================================================
# ORDER & PAYMENT MODELS
# ============================================================================

class Order(SQLModel, table=True):
    """Order placed by a user"""
    id: Optional[int] = Field(default=None, primary_key=True)
    order_id: str = Field(default_factory=lambda: str(uuid.uuid4()), unique=True, index=True)
    user_id: int = Field(foreign_key="user.id", index=True)

    total_amount: float = Field(gt=0)
    tax_amount: float = Field(default=0, ge=0)
    shipping_amount: float = Field(default=0, ge=0)
    discount_amount: float = Field(default=0, ge=0)

    status: OrderStatus = Field(
        sa_column=Column(SQLEnum(OrderStatus), default=OrderStatus.PENDING, index=True)
    )
    shipping_address: str = Field(max_length=500)
    pincode: str = Field(max_length=20)
    city: str = Field(max_length=100)
    state: str = Field(max_length=100)

    # BUG FIX #10: Replace deprecated datetime.utcnow() with datetime.now(timezone.utc)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc), index=True)
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    # Relationships
    user: User = Relationship(back_populates="orders")
    items: List["OrderItem"] = Relationship(back_populates="order", cascade_delete=True)
    payment: Optional["Payment"] = Relationship(back_populates="order", cascade_delete=True)


class OrderItem(SQLModel, table=True):
    """Individual item in an order"""
    id: Optional[int] = Field(default=None, primary_key=True)
    order_id: int = Field(foreign_key="order.id", index=True)
    product_id: int = Field(foreign_key="product.id", index=True)

    quantity: int = Field(gt=0)
    unit_price: float = Field(gt=0)
    total_price: float = Field(gt=0)

    # Relationships
    order: Order = Relationship(back_populates="items")
    product: Product = Relationship(back_populates="order_items")


class Payment(SQLModel, table=True):
    """Payment details for an order (Razorpay integration)"""
    id: Optional[int] = Field(default=None, primary_key=True)
    razorpay_order_id: str = Field(unique=True, index=True, max_length=100)
    razorpay_payment_id: Optional[str] = Field(default=None, unique=True, max_length=100, index=True)
    razorpay_signature: Optional[str] = Field(default=None, max_length=500)

    order_id: int = Field(foreign_key="order.id", unique=True, index=True)

    amount: float = Field(gt=0)
    currency: str = Field(default="INR", max_length=3)

    status: PaymentStatus = Field(
        sa_column=Column(SQLEnum(PaymentStatus), default=PaymentStatus.PENDING, index=True)
    )

    method: Optional[str] = Field(default=None, max_length=50)  # "card", "upi", "wallet", etc.

    notes: Optional[str] = Field(default=None, max_length=500)  # Additional payment notes

    # BUG FIX #10: Replace deprecated datetime.utcnow() with datetime.now(timezone.utc)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc), index=True)
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    # Relationships
    order: Order = Relationship(back_populates="payment")


# ============================================================================
# REQUEST/RESPONSE SCHEMAS
# ============================================================================

class BrandRead(SQLModel):
    """Schema for reading Brand data"""
    id: int
    name: str
    logo_url: Optional[str] = None


class VehicleModelRead(SQLModel):
    """Schema for reading VehicleModel data"""
    id: int
    name: str
    year: int
    brand: BrandRead


class ProductRead(SQLModel):
    """Schema for reading Product data"""
    id: int
    product_id: str
    name: str
    description: Optional[str] = None
    price: float
    category: str
    image_url: Optional[str] = None
    thumbnail_url: Optional[str] = None
    sku: str
    is_active: bool


class RazorpayOrderRequest(SQLModel):
    """Request schema for creating Razorpay order"""
    # User info (find-or-create user)
    email: str
    phone: str
    name: str
    # Shipping
    shipping_address: str
    pincode: str
    city: str
    state: str
    # Payment
    amount: float  # Total amount in paise (smallest currency unit)
    currency: str = "INR"
    notes: Optional[dict] = None  # Additional metadata


class RazorpayWebhookPayload(SQLModel):
    """Webhook payload structure from Razorpay"""
    event: str
    created_at: int
    entity: dict


class SignupRequest(SQLModel):
    """Request schema for user signup"""
    email: str
    phone: str
    first_name: str
    last_name: str
    password: str

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        """Validate email format"""
        email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(email_pattern, v):
            raise ValueError("Invalid email format")
        return v

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        """Validate Indian phone number (10 digits)"""
        phone_pattern = r"^[6-9]\d{9}$"
        if not re.match(phone_pattern, v):
            raise ValueError("Invalid Indian phone number. Must be 10 digits starting with 6-9")
        return v


class LoginRequest(SQLModel):
    """Request schema for user login"""
    email: str
    password: str


class UserRead(SQLModel):
    """Response schema for user data (no password)"""
    id: int
    user_id: str
    email: str
    phone: str
    first_name: str
    last_name: str


class CartItemRequest(SQLModel):
    """Request: add/update cart item"""
    product_id: int
    quantity: int = 1


class CartItemRead(SQLModel):
    """Response: single cart item with product info"""
    id: int
    product_id: int
    product_name: str
    product_price: float
    product_image: Optional[str] = None
    quantity: int


class PaymentVerifyRequest(SQLModel):
    """Request: verify Razorpay payment signature"""
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str
