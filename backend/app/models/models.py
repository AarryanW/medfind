import uuid
import enum
from sqlalchemy import (
    Column,
    String,
    Float,
    Integer,
    DateTime,
    ForeignKey,
    Text,
    Uuid,
    Boolean,
    Date,
    Numeric,
    Enum,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.database import Base


class InventoryStatus(str, enum.Enum):
    IN_STOCK = "In Stock"
    LOW_STOCK = "Low Stock"
    OUT_OF_STOCK = "Out Of Stock"
    EXPIRED = "Expired"


class StockActionType(str, enum.Enum):
    ADDED = "Added"
    UPDATED = "Updated"
    SOLD = "Sold"
    RETURNED = "Returned"
    DELETED = "Deleted"


class BillingStatus(str, enum.Enum):
    PAID = "Paid"
    PENDING = "Pending"
    CANCELLED = "Cancelled"


class RequestStatus(str, enum.Enum):
    PENDING = "Pending"
    ACCEPTED = "Accepted"
    REJECTED = "Rejected"
    FULFILLED = "Fulfilled"


class User(Base):
    __tablename__ = "users"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, nullable=False, index=True)
    phone = Column(String(20), nullable=True)
    password = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False, default="admin")
    profile_image_url = Column(String(500), nullable=True)
    pharmacy_id = Column(Uuid, ForeignKey("pharmacies.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    pharmacy = relationship("Pharmacy", back_populates="owner")
    tokens = relationship("DeviceToken", back_populates="user", cascade="all, delete-orphan")


class Pharmacy(Base):
    __tablename__ = "pharmacies"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    name = Column(String(150), nullable=False)
    owner_name = Column(String(100), nullable=False)
    address = Column(Text, nullable=False)
    city = Column(String(100), nullable=False)
    state = Column(String(100), nullable=False)
    pincode = Column(String(10), nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    phone = Column(String(20), nullable=False)
    email = Column(String(150), nullable=False)
    license_number = Column(String(50), unique=True, nullable=False, index=True)
    gst_number = Column(String(20), nullable=True)
    working_hours = Column(String(200), nullable=True)
    shop_image_urls = Column(Text, nullable=True)
    license_image_urls = Column(Text, nullable=True)
    verification_doc_urls = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    owner = relationship("User", back_populates="pharmacy", uselist=False)
    inventory_items = relationship("InventoryItem", back_populates="pharmacy", cascade="all, delete-orphan")
    stocks = relationship("Stock", back_populates="pharmacy", cascade="all, delete-orphan")
    billing_records = relationship("BillingRecord", back_populates="pharmacy", cascade="all, delete-orphan")
    customer_requests = relationship("CustomerRequest", back_populates="pharmacy", cascade="all, delete-orphan")
    activity_logs = relationship("ActivityLog", back_populates="pharmacy", cascade="all, delete-orphan")


class Medicine(Base):
    __tablename__ = "medicines"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    name = Column(String(150), nullable=False, index=True)
    generic_name = Column(String(150), nullable=True, index=True)
    brand_name = Column(String(150), nullable=True, index=True)
    manufacturer = Column(String(100), nullable=True)
    strength = Column(String(50), nullable=True)
    category = Column(String(100), nullable=True)
    prescription_required = Column(Boolean, default=False)
    storage_instructions = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    inventory_items = relationship("InventoryItem", back_populates="medicine", cascade="all, delete-orphan")


class InventoryItem(Base):
    __tablename__ = "inventory_items"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    pharmacy_id = Column(Uuid, ForeignKey("pharmacies.id", ondelete="CASCADE"), nullable=False, index=True)
    medicine_id = Column(Uuid, ForeignKey("medicines.id", ondelete="CASCADE"), nullable=False, index=True)
    batch_number = Column(String(50), nullable=False)
    date_added = Column(Date, nullable=False, server_default=func.current_date())
    manufacturing_date = Column(Date, nullable=True)
    expiry_date = Column(Date, nullable=False)
    quantity = Column(Integer, nullable=False, default=0)
    mrp = Column(Numeric(10, 2), nullable=False, default=0)
    gst = Column(Numeric(5, 2), nullable=False, default=0)
    in_stock = Column(Boolean, default=True)
    status = Column(Enum(InventoryStatus), nullable=False, default=InventoryStatus.IN_STOCK)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    pharmacy = relationship("Pharmacy", back_populates="inventory_items")
    medicine = relationship("Medicine", back_populates="inventory_items")
    stock = relationship("Stock", back_populates="inventory_item", uselist=False, cascade="all, delete-orphan")


class Stock(Base):
    __tablename__ = "stocks"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    pharmacy_id = Column(Uuid, ForeignKey("pharmacies.id", ondelete="CASCADE"), nullable=False, index=True)
    inventory_item_id = Column(Uuid, ForeignKey("inventory_items.id", ondelete="CASCADE"), nullable=False, unique=True)
    current_quantity = Column(Integer, nullable=False, default=0)
    available_quantity = Column(Integer, nullable=False, default=0)
    reserved_quantity = Column(Integer, nullable=False, default=0)
    low_stock_threshold = Column(Integer, nullable=False, default=10)
    status = Column(Enum(InventoryStatus), nullable=False, default=InventoryStatus.IN_STOCK)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    pharmacy = relationship("Pharmacy", back_populates="stocks")
    inventory_item = relationship("InventoryItem", back_populates="stock")


class StockHistory(Base):
    __tablename__ = "stock_history"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    pharmacy_id = Column(Uuid, ForeignKey("pharmacies.id", ondelete="CASCADE"), nullable=False, index=True)
    inventory_item_id = Column(Uuid, ForeignKey("inventory_items.id", ondelete="SET NULL"), nullable=True)
    medicine_name = Column(String(150), nullable=False)
    action_type = Column(Enum(StockActionType), nullable=False)
    previous_quantity = Column(Integer, nullable=False)
    updated_quantity = Column(Integer, nullable=False)
    difference = Column(Integer, nullable=False)
    updated_by = Column(String(100), nullable=False)
    remarks = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)


class BillingRecord(Base):
    __tablename__ = "billing_records"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    pharmacy_id = Column(Uuid, ForeignKey("pharmacies.id", ondelete="CASCADE"), nullable=False, index=True)
    invoice_number = Column(String(50), nullable=False, unique=True, index=True)
    customer_name = Column(String(150), nullable=False)
    medicines = Column(Text, nullable=False)
    quantity = Column(Integer, nullable=False)
    amount = Column(Numeric(12, 2), nullable=False)
    payment_method = Column(String(50), nullable=False)
    status = Column(Enum(BillingStatus), nullable=False, default=BillingStatus.PAID)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    pharmacy = relationship("Pharmacy", back_populates="billing_records")


class CustomerRequest(Base):
    __tablename__ = "customer_requests"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    pharmacy_id = Column(Uuid, ForeignKey("pharmacies.id", ondelete="CASCADE"), nullable=True, index=True)
    customer_name = Column(String(150), nullable=False)
    phone_number = Column(String(20), nullable=False)
    address = Column(Text, nullable=True)
    medicine_name = Column(String(150), nullable=False)
    brand = Column(String(150), nullable=True)
    quantity = Column(Integer, nullable=False, default=1)
    prescription_image_url = Column(String(500), nullable=True)
    status = Column(Enum(RequestStatus), nullable=False, default=RequestStatus.PENDING)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    pharmacy = relationship("Pharmacy", back_populates="customer_requests")


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    pharmacy_id = Column(Uuid, ForeignKey("pharmacies.id", ondelete="CASCADE"), nullable=False, index=True)
    action = Column(String(200), nullable=False)
    entity_type = Column(String(50), nullable=False)
    entity_id = Column(String(50), nullable=True)
    performed_by = Column(String(100), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    pharmacy = relationship("Pharmacy", back_populates="activity_logs")


class SearchLog(Base):
    __tablename__ = "search_logs"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    pharmacy_id = Column(Uuid, ForeignKey("pharmacies.id", ondelete="CASCADE"), nullable=True, index=True)
    query = Column(String(200), nullable=False)
    medicine_name = Column(String(150), nullable=True)
    brand = Column(String(150), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)


class DeviceToken(Base):
    __tablename__ = "device_tokens"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    user_id = Column(Uuid, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    token = Column(String(255), nullable=False, unique=True)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    user = relationship("User", back_populates="tokens")


class TokenBlacklist(Base):
    __tablename__ = "token_blacklist"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    token_jti = Column(String(255), unique=True, nullable=False, index=True)
    expires_at = Column(DateTime(timezone=True), nullable=False)


# Backward compatibility alias
Inventory = InventoryItem
