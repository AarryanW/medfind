from datetime import date, datetime
from decimal import Decimal
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator


# ── Auth ──────────────────────────────────────────────────────────────────────

class SignupRequest(BaseModel):
    owner_name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    phone_number: str = Field(..., min_length=10, max_length=15)
    password: str = Field(..., min_length=8, max_length=128)
    confirm_password: str
    shop_name: str = Field(..., min_length=2, max_length=150)
    drug_license_number: str = Field(..., min_length=5, max_length=50)
    gst_number: Optional[str] = None
    address: str = Field(..., min_length=5)
    city: str
    state: str
    pincode: str = Field(..., min_length=6, max_length=6)
    latitude: float
    longitude: float
    profile_image_url: Optional[str] = None
    license_image_url: Optional[str] = None
    verification_doc_urls: Optional[list[str]] = None

    @model_validator(mode="after")
    def validate_passwords(self):
        if self.password != self.confirm_password:
            raise ValueError("Passwords do not match")
        return self

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        if not any(c.isupper() for c in v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not any(c.isdigit() for c in v):
            raise ValueError("Password must contain at least one digit")
        return v


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: UUID
    name: str
    email: EmailStr
    phone: Optional[str] = None
    role: str
    pharmacy_id: Optional[UUID] = None
    profile_image_url: Optional[str] = None

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class MessageResponse(BaseModel):
    message: str
    status: str = "success"


# ── Medicine ──────────────────────────────────────────────────────────────────

class MedicineBase(BaseModel):
    name: str
    generic_name: Optional[str] = None
    brand_name: Optional[str] = None
    manufacturer: Optional[str] = None
    strength: Optional[str] = None
    category: Optional[str] = None
    prescription_required: bool = False
    storage_instructions: Optional[str] = None


class MedicineCreate(MedicineBase):
    pass


class MedicineOut(MedicineBase):
    id: UUID
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ── Pharmacy ──────────────────────────────────────────────────────────────────

class PharmacyProfileOut(BaseModel):
    id: UUID
    name: str
    owner_name: str
    phone: str
    email: str
    license_number: str
    gst_number: Optional[str] = None
    address: str
    city: str
    state: str
    pincode: str
    latitude: float
    longitude: float
    working_hours: Optional[str] = None
    shop_image_urls: list[str] = []
    license_image_urls: list[str] = []
    verification_doc_urls: list[str] = []

    class Config:
        from_attributes = True


class PharmacyProfileUpdate(BaseModel):
    name: Optional[str] = None
    owner_name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[EmailStr] = None
    gst_number: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    working_hours: Optional[str] = None
    shop_image_urls: Optional[list[str]] = None
    license_image_urls: Optional[list[str]] = None


# ── Inventory ─────────────────────────────────────────────────────────────────

class InventoryCreate(BaseModel):
    medicine_name: str
    generic_name: Optional[str] = None
    brand_name: Optional[str] = None
    manufacturer: Optional[str] = None
    strength: Optional[str] = None
    batch_number: str
    manufacturing_date: Optional[date] = None
    expiry_date: date
    quantity: int = Field(..., ge=0)
    mrp: Decimal = Field(..., ge=0)
    gst: Decimal = Field(default=Decimal("0"), ge=0)
    category: Optional[str] = None
    prescription_required: bool = False
    storage_instructions: Optional[str] = None
    medicine_id: Optional[UUID] = None


class InventoryUpdate(BaseModel):
    batch_number: Optional[str] = None
    manufacturing_date: Optional[date] = None
    expiry_date: Optional[date] = None
    quantity: Optional[int] = Field(None, ge=0)
    mrp: Optional[Decimal] = Field(None, ge=0)
    gst: Optional[Decimal] = Field(None, ge=0)
    category: Optional[str] = None
    prescription_required: Optional[bool] = None
    storage_instructions: Optional[str] = None


class InventoryOut(BaseModel):
    id: UUID
    pharmacy_id: UUID
    medicine_id: UUID
    medicine_name: str
    generic_name: Optional[str] = None
    brand_name: Optional[str] = None
    manufacturer: Optional[str] = None
    strength: Optional[str] = None
    batch_number: str
    date_added: date
    manufacturing_date: Optional[date] = None
    expiry_date: date
    quantity: int
    mrp: float
    gst: float
    in_stock: bool
    status: str
    updated_at: datetime

    class Config:
        from_attributes = True


class InventoryListResponse(BaseModel):
    items: list[InventoryOut]
    total: int
    page: int
    page_size: int
    total_pages: int


class BulkDeleteRequest(BaseModel):
    ids: list[UUID]


# ── Stock ─────────────────────────────────────────────────────────────────────

class StockOut(BaseModel):
    id: UUID
    inventory_item_id: UUID
    medicine_name: str
    current_quantity: int
    available_quantity: int
    reserved_quantity: int
    low_stock_threshold: int
    status: str
    updated_at: datetime


class StockHistoryOut(BaseModel):
    id: UUID
    medicine_name: str
    action_type: str
    previous_quantity: int
    updated_quantity: int
    difference: int
    updated_by: str
    remarks: Optional[str] = None
    created_at: datetime


class StockHistoryListResponse(BaseModel):
    items: list[StockHistoryOut]
    total: int
    page: int
    page_size: int


# ── Billing ───────────────────────────────────────────────────────────────────

class BillingOut(BaseModel):
    id: UUID
    invoice_number: str
    customer_name: str
    medicines: str
    quantity: int
    amount: float
    payment_method: str
    status: str
    created_at: datetime


class BillingListResponse(BaseModel):
    items: list[BillingOut]
    total: int
    page: int
    page_size: int


# ── Customer Requests ─────────────────────────────────────────────────────────

class CustomerRequestOut(BaseModel):
    id: UUID
    customer_name: str
    phone_number: str
    address: Optional[str] = None
    medicine_name: str
    brand: Optional[str] = None
    quantity: int
    prescription_image_url: Optional[str] = None
    status: str
    created_at: datetime


class CustomerRequestUpdate(BaseModel):
    status: str


class CustomerRequestListResponse(BaseModel):
    items: list[CustomerRequestOut]
    total: int
    page: int
    page_size: int


# ── Dashboard ─────────────────────────────────────────────────────────────────

class DashboardStats(BaseModel):
    total_medicines: int
    medicines_in_stock: int
    low_stock_medicines: int
    out_of_stock_medicines: int
    todays_requests: int
    pending_requests: int
    revenue_summary: float
    revenue_today: float


class ActivityOut(BaseModel):
    id: UUID
    action: str
    entity_type: str
    entity_id: Optional[str] = None
    performed_by: str
    created_at: datetime


class RevenueChartPoint(BaseModel):
    date: str
    revenue: float


class DashboardResponse(BaseModel):
    stats: DashboardStats
    recent_activities: list[ActivityOut]
    revenue_chart: list[RevenueChartPoint]


# ── Analytics ─────────────────────────────────────────────────────────────────

class AnalyticsItem(BaseModel):
    name: str
    count: int


class TrendPoint(BaseModel):
    period: str
    count: int


class DemandAnalyticsResponse(BaseModel):
    most_searched_medicines: list[AnalyticsItem]
    most_requested_brands: list[AnalyticsItem]
    search_trends: list[TrendPoint]
    request_trends: list[TrendPoint]
    monthly_demand: list[TrendPoint]
