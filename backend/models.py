"""
SQLModel Database Schema for E-commerce Platform
Integrates Pydantic validation with SQLAlchemy ORM
"""

from datetime import datetime, timezone
from typing import Optional, List
from enum import Enum
import uuid
import re
import json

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
    is_admin: bool = Field(default=False)

    # Default shipping address
    default_address: Optional[str] = Field(default=None, max_length=500)
    default_pincode: Optional[str] = Field(default=None, max_length=20)
    default_city: Optional[str] = Field(default=None, max_length=100)
    default_state: Optional[str] = Field(default=None, max_length=100)

    # BUG FIX #10: Replace deprecated datetime.utcnow() with datetime.now(timezone.utc)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    # Relationships
    orders: List["Order"] = Relationship(back_populates="user", cascade_delete=True)
    cart_items: List["CartItem"] = Relationship(back_populates="user", cascade_delete=True)
    reviews: List["Review"] = Relationship(back_populates="user", cascade_delete=True)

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
    selected_color: Optional[str] = Field(default=None, max_length=50)
    selected_size: Optional[str] = Field(default=None, max_length=20)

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
    # New canonical admin field. `name` is kept for backwards compatibility.
    title: Optional[str] = Field(default=None, max_length=255, index=True)
    name: str = Field(max_length=255, index=True)
    description: Optional[str] = Field(default=None, max_length=2000)
    price: float = Field(gt=0)  # Price must be positive
    cost_price: float = Field(default=0, ge=0)
    quantity_in_stock: int = Field(default=0, ge=0)
    reorder_threshold: int = Field(default=5, ge=0)

    # Image URLs
    image_url: Optional[str] = Field(default=None, max_length=500)
    thumbnail_url: Optional[str] = Field(default=None, max_length=500)
    image_urls: Optional[str] = Field(default=None, max_length=4000)  # JSON array of image URLs

    category: str = Field(max_length=100, index=True)  # e.g., "Engine Parts", "Accessories"
    sku: str = Field(unique=True, index=True, max_length=50)
    bike_model_compatibility: Optional[str] = Field(default=None, max_length=2000)  # JSON array

    # Color & Size options (stored as JSON arrays)
    available_colors: Optional[str] = Field(default=None, max_length=500)  # e.g. '["Black","Silver"]'
    available_sizes: Optional[str] = Field(default=None, max_length=500)   # e.g. '["Universal"]'
    color_images: Optional[str] = Field(default=None, max_length=2000)    # e.g. '{"Black": "/url1", "Silver": "/url2"}'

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
    reviews: List["Review"] = Relationship(back_populates="product", cascade_delete=True)

    @property
    def colors_list(self) -> list[str]:
        """Parse available_colors JSON string into list"""
        if not self.available_colors:
            return []
        try:
            return json.loads(self.available_colors)
        except (json.JSONDecodeError, TypeError):
            return []

    @property
    def sizes_list(self) -> list[str]:
        """Parse available_sizes JSON string into list"""
        if not self.available_sizes:
            return []
        try:
            return json.loads(self.available_sizes)
        except (json.JSONDecodeError, TypeError):
            return []

    @property
    def color_images_dict(self) -> dict[str, str]:
        """Parse color_images JSON string into dict"""
        if not self.color_images:
            return {}
        try:
            return json.loads(self.color_images)
        except (json.JSONDecodeError, TypeError):
            return {}

    @property
    def image_urls_list(self) -> list[str]:
        """Parse image_urls JSON string into list"""
        if not self.image_urls:
            return []
        try:
            return json.loads(self.image_urls)
        except (json.JSONDecodeError, TypeError):
            return []

    @property
    def bike_model_compatibility_list(self) -> list[str]:
        """Parse bike_model_compatibility JSON string into list"""
        if not self.bike_model_compatibility:
            return []
        try:
            return json.loads(self.bike_model_compatibility)
        except (json.JSONDecodeError, TypeError):
            return []

    @property
    def stock_status(self) -> str:
        """Computed stock state for dashboards."""
        if self.quantity_in_stock <= 0:
            return "OUT_OF_STOCK"
        if self.quantity_in_stock < self.reorder_threshold:
            return "LOW_STOCK"
        return "IN_STOCK"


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

    selected_color: Optional[str] = Field(default=None, max_length=50)
    selected_size: Optional[str] = Field(default=None, max_length=20)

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


class Review(SQLModel, table=True):
    """Product review by a user"""
    id: Optional[int] = Field(default=None, primary_key=True)
    product_id: int = Field(foreign_key="product.id", index=True)
    user_id: int = Field(foreign_key="user.id", index=True)
    rating: int = Field(ge=1, le=5)  # 1-5 stars
    title: Optional[str] = Field(default=None, max_length=200)
    text: str = Field(default="", max_length=2000)
    comment: Optional[str] = Field(default=None, max_length=1000)
    is_approved: bool = Field(default=False, index=True)
    is_hidden: bool = Field(default=False, index=True)
    admin_reply: Optional[str] = Field(default=None, max_length=1000)
    moderated_by_user_id: Optional[int] = Field(default=None, index=True)
    moderated_at: Optional[datetime] = Field(default=None, index=True)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc), index=True)
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    # Relationships
    product: Product = Relationship(back_populates="reviews")
    user: User = Relationship(back_populates="reviews")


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
    title: Optional[str] = None
    name: str
    description: Optional[str] = None
    price: float
    cost_price: float = 0
    quantity_in_stock: int
    reorder_threshold: int = 5
    stock_status: str = "IN_STOCK"
    category: str
    image_url: Optional[str] = None
    thumbnail_url: Optional[str] = None
    image_urls: list[str] = []
    sku: str
    bike_model_compatibility: list[str] = []
    is_active: bool
    available_colors: list[str] = []
    available_sizes: list[str] = []
    color_images: dict[str, str] = {}
    avg_rating: float = 0
    review_count: int = 0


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

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        """Validate password strength"""
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters long")
        if not re.search(r"[A-Z]", v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not re.search(r"[a-z]", v):
            raise ValueError("Password must contain at least one lowercase letter")
        if not re.search(r"\d", v):
            raise ValueError("Password must contain at least one digit")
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
    is_admin: bool = False


class CartItemRequest(SQLModel):
    """Request: add/update cart item"""
    product_id: int
    quantity: int = 1
    selected_color: Optional[str] = None
    selected_size: Optional[str] = None


class CartItemRead(SQLModel):
    """Response: single cart item with product info"""
    id: int
    product_id: int
    product_name: str
    product_price: float
    product_image: Optional[str] = None
    quantity: int
    selected_color: Optional[str] = None
    selected_size: Optional[str] = None


class PaymentVerifyRequest(SQLModel):
    """Request: verify Razorpay payment signature"""
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


# ============================================================================
# PHASE 1: NEW SCHEMAS
# ============================================================================

class VehicleModelBrief(SQLModel):
    """Compact vehicle model info for PDP compatibility list"""
    id: int
    name: str
    year: int
    brand_name: str


class ProductDetailRead(SQLModel):
    """Extended product schema for PDP with compatible vehicles"""
    id: int
    product_id: str
    title: Optional[str] = None
    name: str
    description: Optional[str] = None
    price: float
    cost_price: float = 0
    quantity_in_stock: int
    reorder_threshold: int = 5
    stock_status: str = "IN_STOCK"
    category: str
    image_url: Optional[str] = None
    thumbnail_url: Optional[str] = None
    image_urls: list[str] = []
    sku: str
    bike_model_compatibility: list[str] = []
    is_active: bool
    created_at: datetime
    available_colors: list[str] = []
    available_sizes: list[str] = []
    color_images: dict[str, str] = {}
    compatible_vehicles: List[VehicleModelBrief] = []
    avg_rating: float = 0
    review_count: int = 0


class OrderItemRead(SQLModel):
    """Order item with product info for order detail"""
    id: int
    product_id: int
    product_name: str
    product_image: Optional[str] = None
    quantity: int
    unit_price: float
    total_price: float
    selected_color: Optional[str] = None
    selected_size: Optional[str] = None


class PaymentRead(SQLModel):
    """Payment summary for order detail"""
    status: str
    method: Optional[str] = None
    razorpay_payment_id: Optional[str] = None
    created_at: datetime


class OrderRead(SQLModel):
    """Order summary for list view"""
    id: int
    order_id: str
    total_amount: float
    status: str
    item_count: int = 0
    created_at: datetime


class OrderDetailRead(SQLModel):
    """Full order detail with items and payment"""
    id: int
    order_id: str
    total_amount: float
    tax_amount: float
    shipping_amount: float
    discount_amount: float
    status: str
    shipping_address: str
    pincode: str
    city: str
    state: str
    created_at: datetime
    items: List[OrderItemRead] = []
    payment: Optional[PaymentRead] = None


class ProfileUpdate(SQLModel):
    """Request: update user profile"""
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            phone_pattern = r"^[6-9]\d{9}$"
            if not re.match(phone_pattern, v):
                raise ValueError("Invalid Indian phone number. Must be 10 digits starting with 6-9")
        return v


class AddressUpdate(SQLModel):
    """Request: update default shipping address"""
    address: str = Field(max_length=500)
    pincode: str = Field(max_length=20)
    city: str = Field(max_length=100)
    state: str = Field(max_length=100)

    @field_validator("pincode")
    @classmethod
    def validate_pincode(cls, v: str) -> str:
        if not re.match(r"^\d{6}$", v):
            raise ValueError("Pincode must be exactly 6 digits")
        return v


class ProfileRead(SQLModel):
    """Response: user profile with address"""
    id: int
    user_id: str
    email: str
    phone: str
    first_name: str
    last_name: str
    default_address: Optional[str] = None
    default_pincode: Optional[str] = None
    default_city: Optional[str] = None
    default_state: Optional[str] = None
    created_at: datetime


class CategoryInfo(SQLModel):
    """Category with product count for SEO and navigation"""
    name: str
    slug: str
    product_count: int


# ============================================================================
# ADMIN SCHEMAS
# ============================================================================

class AdminProductCreate(SQLModel):
    """Request: create a new product from admin panel"""
    title: Optional[str] = Field(default=None, max_length=255)
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    price: float = Field(gt=0)
    cost_price: float = Field(default=0, ge=0)
    category: str = Field(max_length=100)
    sku: str = Field(max_length=50)
    quantity_in_stock: int = Field(default=0, ge=0)
    reorder_threshold: int = Field(default=5, ge=0)
    image_url: Optional[str] = Field(default=None, max_length=500)
    thumbnail_url: Optional[str] = Field(default=None, max_length=500)
    image_urls: Optional[List[str]] = None
    bike_model_compatibility: Optional[List[str]] = None
    available_colors: Optional[List[str]] = None
    available_sizes: Optional[List[str]] = None
    color_images: Optional[dict[str, str]] = None
    vehicle_model_ids: Optional[List[int]] = None


class AdminProductUpdate(SQLModel):
    """Request: update an existing product from admin panel"""
    title: Optional[str] = Field(default=None, max_length=255)
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    price: Optional[float] = Field(default=None, gt=0)
    cost_price: Optional[float] = Field(default=None, ge=0)
    category: Optional[str] = Field(default=None, max_length=100)
    sku: Optional[str] = Field(default=None, max_length=50)
    quantity_in_stock: Optional[int] = Field(default=None, ge=0)
    reorder_threshold: Optional[int] = Field(default=None, ge=0)
    image_url: Optional[str] = Field(default=None, max_length=500)
    thumbnail_url: Optional[str] = Field(default=None, max_length=500)
    image_urls: Optional[List[str]] = None
    bike_model_compatibility: Optional[List[str]] = None
    available_colors: Optional[List[str]] = None
    available_sizes: Optional[List[str]] = None
    color_images: Optional[dict[str, str]] = None
    is_active: Optional[bool] = None
    vehicle_model_ids: Optional[List[int]] = None


class AdminProductRead(SQLModel):
    """Response: product info for admin panel (includes stock & inactive)"""
    id: int
    product_id: str
    title: Optional[str] = None
    name: str
    description: Optional[str] = None
    price: float
    cost_price: float = 0
    quantity_in_stock: int
    reorder_threshold: int = 5
    stock_status: str = "IN_STOCK"
    category: str
    image_url: Optional[str] = None
    thumbnail_url: Optional[str] = None
    image_urls: list[str] = []
    sku: str
    bike_model_compatibility: list[str] = []
    is_active: bool
    available_colors: list[str] = []
    available_sizes: list[str] = []
    color_images: dict[str, str] = {}
    vehicle_model_ids: List[int] = []
    avg_rating: float = 0
    review_count: int = 0
    created_at: datetime
    updated_at: datetime


class AdminDashboardStats(SQLModel):
    """Response: admin dashboard statistics"""
    total_products: int
    active_products: int
    low_stock_count: int
    out_of_stock_count: int
    total_orders: int
    total_revenue: float
    categories_count: int


class StockUpdateRequest(SQLModel):
    """Request: update product stock quantity"""
    quantity: int = Field(ge=0)


class ReviewCreate(SQLModel):
    """Request: create a product review"""
    rating: int = Field(ge=1, le=5)
    title: Optional[str] = Field(default=None, max_length=200)
    text: str = Field(default="", max_length=2000)
    comment: Optional[str] = Field(default=None, max_length=1000)


class ReviewRead(SQLModel):
    """Response: product review with user info"""
    id: int
    rating: int
    title: Optional[str] = None
    text: str = ""
    comment: Optional[str] = None
    user_name: str
    is_approved: bool = False
    is_hidden: bool = False
    admin_reply: Optional[str] = None
    created_at: datetime


class ReviewModerationUpdate(SQLModel):
    """Request: admin moderation action for reviews"""
    is_approved: Optional[bool] = None
    is_hidden: Optional[bool] = None
    admin_reply: Optional[str] = Field(default=None, max_length=1000)


class ReviewStats(SQLModel):
    """Response: review aggregate stats for a product"""
    avg_rating: float
    total_count: int
    distribution: dict[int, int]  # {5: 10, 4: 5, 3: 2, 2: 1, 1: 0}
