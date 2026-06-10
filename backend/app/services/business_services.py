from datetime import datetime, timezone
from math import ceil

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core import security
from app.core.config import settings
from app.core.utils import compute_inventory_status, decimal_to_float, deserialize_json_list, serialize_json_list
from app.models.models import (
    BillingRecord,
    BillingStatus,
    CustomerRequest,
    InventoryItem,
    Medicine,
    Pharmacy,
    RequestStatus,
    SearchLog,
    StockActionType,
    TokenBlacklist,
    User,
)
from app.schemas import schemas
from app.services.repositories import (
    ActivityRepository,
    InventoryRepository,
    MedicineRepository,
    StockHistoryRepository,
    StockRepository,
)


class AuthService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def signup(self, payload: schemas.SignupRequest) -> schemas.Token:
        if self.db.query(User).filter(User.email == payload.email).first():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")

        if self.db.query(Pharmacy).filter(Pharmacy.license_number == payload.drug_license_number).first():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Drug license number already registered")

        pharmacy = Pharmacy(
            name=payload.shop_name,
            owner_name=payload.owner_name,
            address=payload.address,
            city=payload.city,
            state=payload.state,
            pincode=payload.pincode,
            latitude=payload.latitude,
            longitude=payload.longitude,
            phone=payload.phone_number,
            email=payload.email,
            license_number=payload.drug_license_number,
            gst_number=payload.gst_number,
            license_image_urls=serialize_json_list([payload.license_image_url] if payload.license_image_url else []),
            verification_doc_urls=serialize_json_list(payload.verification_doc_urls),
        )
        self.db.add(pharmacy)
        self.db.flush()

        user = User(
            name=payload.owner_name,
            email=payload.email,
            phone=payload.phone_number,
            password=security.get_password_hash(payload.password),
            role="admin",
            pharmacy_id=pharmacy.id,
            profile_image_url=payload.profile_image_url,
        )
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)

        token = security.create_access_token({"sub": str(user.id), "role": user.role})
        return schemas.Token(access_token=token, user=user)

    def login(self, payload: schemas.LoginRequest) -> schemas.Token:
        user = self.db.query(User).filter(User.email == payload.email).first()
        if not user or not security.verify_password(payload.password, user.password):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Incorrect email or password")
        token = security.create_access_token({"sub": str(user.id), "role": user.role})
        return schemas.Token(access_token=token, user=user)

    def logout(self, token: str) -> schemas.MessageResponse:
        payload = security.decode_access_token(token)
        if payload and payload.get("jti"):
            blacklist = TokenBlacklist(
                token_jti=payload["jti"],
                expires_at=datetime.fromtimestamp(payload["exp"], tz=timezone.utc),
            )
            self.db.add(blacklist)
            self.db.commit()
        return schemas.MessageResponse(message="Logged out successfully")


class InventoryService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.inventory_repo = InventoryRepository(db)
        self.medicine_repo = MedicineRepository(db)
        self.stock_repo = StockRepository(db)
        self.history_repo = StockHistoryRepository(db)
        self.activity_repo = ActivityRepository(db)

    def _to_out(self, item: InventoryItem) -> schemas.InventoryOut:
        med = item.medicine
        return schemas.InventoryOut(
            id=item.id,
            pharmacy_id=item.pharmacy_id,
            medicine_id=item.medicine_id,
            medicine_name=med.name,
            generic_name=med.generic_name,
            brand_name=med.brand_name,
            manufacturer=med.manufacturer,
            strength=med.strength,
            batch_number=item.batch_number,
            date_added=item.date_added,
            manufacturing_date=item.manufacturing_date,
            expiry_date=item.expiry_date,
            quantity=item.quantity,
            mrp=decimal_to_float(item.mrp),
            gst=decimal_to_float(item.gst),
            in_stock=item.in_stock,
            status=item.status.value if hasattr(item.status, "value") else str(item.status),
            updated_at=item.updated_at,
        )

    def _resolve_medicine(self, payload: schemas.InventoryCreate) -> Medicine:
        if payload.medicine_id:
            medicine = self.medicine_repo.get_by_id(payload.medicine_id)
            if not medicine:
                raise HTTPException(status_code=404, detail="Medicine not found")
            return medicine
        existing = self.medicine_repo.search(payload.medicine_name, limit=1)
        if existing:
            return existing[0]
        medicine = Medicine(
            name=payload.medicine_name,
            generic_name=payload.generic_name,
            brand_name=payload.brand_name,
            manufacturer=payload.manufacturer,
            strength=payload.strength,
            category=payload.category,
            prescription_required=payload.prescription_required,
            storage_instructions=payload.storage_instructions,
        )
        return self.medicine_repo.create(medicine)

    def list_items(
        self,
        pharmacy_id,
        *,
        search: str | None = None,
        status: str | None = None,
        sort_by: str = "updated_at",
        sort_order: str = "desc",
        page: int = 1,
        page_size: int = 20,
    ) -> schemas.InventoryListResponse:
        items, total = self.inventory_repo.list_paginated(
            pharmacy_id,
            search=search,
            status=status,
            sort_by=sort_by,
            sort_order=sort_order,
            page=page,
            page_size=page_size,
        )
        return schemas.InventoryListResponse(
            items=[self._to_out(i) for i in items],
            total=total,
            page=page,
            page_size=page_size,
            total_pages=max(1, ceil(total / page_size)),
        )

    def create(self, pharmacy_id, payload: schemas.InventoryCreate, user_name: str) -> schemas.InventoryOut:
        medicine = self._resolve_medicine(payload)
        status_val = compute_inventory_status(payload.quantity, payload.expiry_date, settings.LOW_STOCK_THRESHOLD)
        item = InventoryItem(
            pharmacy_id=pharmacy_id,
            medicine_id=medicine.id,
            batch_number=payload.batch_number,
            manufacturing_date=payload.manufacturing_date,
            expiry_date=payload.expiry_date,
            quantity=payload.quantity,
            mrp=payload.mrp,
            gst=payload.gst,
            in_stock=payload.quantity > 0,
            status=status_val,
        )
        self.inventory_repo.create(item)
        self.stock_repo.sync_from_inventory(item, settings.LOW_STOCK_THRESHOLD)
        self.history_repo.create(
            pharmacy_id=pharmacy_id,
            inventory_item_id=item.id,
            medicine_name=medicine.name,
            action_type=StockActionType.ADDED,
            previous_quantity=0,
            updated_quantity=payload.quantity,
            updated_by=user_name,
            remarks="Inventory item created",
        )
        self.activity_repo.log(
            pharmacy_id=pharmacy_id,
            action=f"Added {medicine.name} to inventory",
            entity_type="inventory",
            entity_id=str(item.id),
            performed_by=user_name,
        )
        self.db.commit()
        self.db.refresh(item)
        return self._to_out(item)

    def update(self, pharmacy_id, item_id, payload: schemas.InventoryUpdate, user_name: str) -> schemas.InventoryOut:
        item = self.inventory_repo.get_by_id(item_id, pharmacy_id)
        if not item:
            raise HTTPException(status_code=404, detail="Inventory item not found")
        prev_qty = item.quantity
        if payload.batch_number is not None:
            item.batch_number = payload.batch_number
        if payload.manufacturing_date is not None:
            item.manufacturing_date = payload.manufacturing_date
        if payload.expiry_date is not None:
            item.expiry_date = payload.expiry_date
        if payload.quantity is not None:
            item.quantity = payload.quantity
        if payload.mrp is not None:
            item.mrp = payload.mrp
        if payload.gst is not None:
            item.gst = payload.gst
        if payload.category is not None and item.medicine:
            item.medicine.category = payload.category
        if payload.prescription_required is not None and item.medicine:
            item.medicine.prescription_required = payload.prescription_required
        if payload.storage_instructions is not None and item.medicine:
            item.medicine.storage_instructions = payload.storage_instructions

        item.in_stock = item.quantity > 0
        item.status = compute_inventory_status(item.quantity, item.expiry_date, settings.LOW_STOCK_THRESHOLD)
        self.stock_repo.sync_from_inventory(item, settings.LOW_STOCK_THRESHOLD)
        self.history_repo.create(
            pharmacy_id=pharmacy_id,
            inventory_item_id=item.id,
            medicine_name=item.medicine.name,
            action_type=StockActionType.UPDATED,
            previous_quantity=prev_qty,
            updated_quantity=item.quantity,
            updated_by=user_name,
        )
        self.activity_repo.log(
            pharmacy_id=pharmacy_id,
            action=f"Updated {item.medicine.name} inventory",
            entity_type="inventory",
            entity_id=str(item.id),
            performed_by=user_name,
        )
        self.db.commit()
        self.db.refresh(item)
        return self._to_out(item)

    def delete(self, pharmacy_id, item_id, user_name: str) -> schemas.MessageResponse:
        item = self.inventory_repo.get_by_id(item_id, pharmacy_id)
        if not item:
            raise HTTPException(status_code=404, detail="Inventory item not found")
        med_name = item.medicine.name
        prev_qty = item.quantity
        self.history_repo.create(
            pharmacy_id=pharmacy_id,
            inventory_item_id=item.id,
            medicine_name=med_name,
            action_type=StockActionType.DELETED,
            previous_quantity=prev_qty,
            updated_quantity=0,
            updated_by=user_name,
        )
        self.inventory_repo.delete(item)
        self.activity_repo.log(
            pharmacy_id=pharmacy_id,
            action=f"Deleted {med_name} from inventory",
            entity_type="inventory",
            entity_id=str(item_id),
            performed_by=user_name,
        )
        self.db.commit()
        return schemas.MessageResponse(message="Inventory item deleted")

    def bulk_delete(self, pharmacy_id, ids: list, user_name: str) -> schemas.MessageResponse:
        count = self.inventory_repo.bulk_delete(ids, pharmacy_id)
        self.activity_repo.log(
            pharmacy_id=pharmacy_id,
            action=f"Bulk deleted {count} inventory items",
            entity_type="inventory",
            performed_by=user_name,
        )
        self.db.commit()
        return schemas.MessageResponse(message=f"Deleted {count} items")


class DashboardService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.activity_repo = ActivityRepository(db)

    def get_dashboard(self, pharmacy_id) -> schemas.DashboardResponse:
        from sqlalchemy import func as sqlfunc
        from datetime import date

        items = self.db.query(InventoryItem).filter(InventoryItem.pharmacy_id == pharmacy_id).all()
        total = len(items)
        in_stock = sum(1 for i in items if i.status.value == "In Stock")
        low_stock = sum(1 for i in items if i.status.value == "Low Stock")
        out_of_stock = sum(1 for i in items if i.status.value == "Out Of Stock")

        today = date.today()
        todays_requests = (
            self.db.query(CustomerRequest)
            .filter(CustomerRequest.pharmacy_id == pharmacy_id, sqlfunc.date(CustomerRequest.created_at) == today)
            .count()
        )
        pending_requests = (
            self.db.query(CustomerRequest)
            .filter(CustomerRequest.pharmacy_id == pharmacy_id, CustomerRequest.status == RequestStatus.PENDING)
            .count()
        )

        revenue_total = (
            self.db.query(sqlfunc.coalesce(sqlfunc.sum(BillingRecord.amount), 0))
            .filter(BillingRecord.pharmacy_id == pharmacy_id, BillingRecord.status == BillingStatus.PAID)
            .scalar()
        )
        revenue_today = (
            self.db.query(sqlfunc.coalesce(sqlfunc.sum(BillingRecord.amount), 0))
            .filter(
                BillingRecord.pharmacy_id == pharmacy_id,
                BillingRecord.status == BillingStatus.PAID,
                sqlfunc.date(BillingRecord.created_at) == today,
            )
            .scalar()
        )

        activities = self.activity_repo.recent(pharmacy_id, limit=10)
        chart_data = (
            self.db.query(
                sqlfunc.date(BillingRecord.created_at).label("day"),
                sqlfunc.coalesce(sqlfunc.sum(BillingRecord.amount), 0).label("revenue"),
            )
            .filter(BillingRecord.pharmacy_id == pharmacy_id, BillingRecord.status == BillingStatus.PAID)
            .group_by(sqlfunc.date(BillingRecord.created_at))
            .order_by(sqlfunc.date(BillingRecord.created_at).desc())
            .limit(7)
            .all()
        )

        return schemas.DashboardResponse(
            stats=schemas.DashboardStats(
                total_medicines=total,
                medicines_in_stock=in_stock,
                low_stock_medicines=low_stock,
                out_of_stock_medicines=out_of_stock,
                todays_requests=todays_requests,
                pending_requests=pending_requests,
                revenue_summary=float(revenue_total or 0),
                revenue_today=float(revenue_today or 0),
            ),
            recent_activities=[
                schemas.ActivityOut(
                    id=a.id,
                    action=a.action,
                    entity_type=a.entity_type,
                    entity_id=a.entity_id,
                    performed_by=a.performed_by,
                    created_at=a.created_at,
                )
                for a in activities
            ],
            revenue_chart=[
                schemas.RevenueChartPoint(date=str(row.day), revenue=float(row.revenue))
                for row in reversed(chart_data)
            ],
        )


class AnalyticsService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_demand_analytics(self, pharmacy_id) -> schemas.DemandAnalyticsResponse:
        from collections import Counter, defaultdict
        from sqlalchemy import func as sqlfunc

        searched = (
            self.db.query(SearchLog.medicine_name, sqlfunc.count(SearchLog.id).label("cnt"))
            .filter(SearchLog.pharmacy_id == pharmacy_id, SearchLog.medicine_name.isnot(None))
            .group_by(SearchLog.medicine_name)
            .order_by(sqlfunc.count(SearchLog.id).desc())
            .limit(10)
            .all()
        )
        brands = (
            self.db.query(CustomerRequest.brand, sqlfunc.count(CustomerRequest.id).label("cnt"))
            .filter(CustomerRequest.pharmacy_id == pharmacy_id, CustomerRequest.brand.isnot(None))
            .group_by(CustomerRequest.brand)
            .order_by(sqlfunc.count(CustomerRequest.id).desc())
            .limit(10)
            .all()
        )

        search_logs = (
            self.db.query(SearchLog)
            .filter(SearchLog.pharmacy_id == pharmacy_id)
            .order_by(SearchLog.created_at.desc())
            .limit(500)
            .all()
        )
        request_logs = (
            self.db.query(CustomerRequest)
            .filter(CustomerRequest.pharmacy_id == pharmacy_id)
            .order_by(CustomerRequest.created_at.desc())
            .limit(500)
            .all()
        )

        search_weekly: Counter[str] = Counter()
        request_weekly: Counter[str] = Counter()
        monthly: Counter[str] = Counter()

        for log in search_logs:
            if log.created_at:
                search_weekly[log.created_at.strftime("%Y-W%W")] += 1
        for req in request_logs:
            if req.created_at:
                request_weekly[req.created_at.strftime("%Y-W%W")] += 1
                monthly[req.created_at.strftime("%Y-%m")] += 1

        return schemas.DemandAnalyticsResponse(
            most_searched_medicines=[schemas.AnalyticsItem(name=r.medicine_name, count=r.cnt) for r in searched],
            most_requested_brands=[schemas.AnalyticsItem(name=r.brand, count=r.cnt) for r in brands],
            search_trends=[schemas.TrendPoint(period=p, count=c) for p, c in sorted(search_weekly.items())[-12:]],
            request_trends=[schemas.TrendPoint(period=p, count=c) for p, c in sorted(request_weekly.items())[-12:]],
            monthly_demand=[schemas.TrendPoint(period=p, count=c) for p, c in sorted(monthly.items())[-12:]],
        )


class PharmacyService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.activity_repo = ActivityRepository(db)

    def get_profile(self, pharmacy_id) -> schemas.PharmacyProfileOut:
        pharmacy = self.db.query(Pharmacy).filter(Pharmacy.id == pharmacy_id).first()
        if not pharmacy:
            raise HTTPException(status_code=404, detail="Pharmacy not found")
        return self._to_out(pharmacy)

    def update_profile(self, pharmacy_id, payload: schemas.PharmacyProfileUpdate, user_name: str) -> schemas.PharmacyProfileOut:
        pharmacy = self.db.query(Pharmacy).filter(Pharmacy.id == pharmacy_id).first()
        if not pharmacy:
            raise HTTPException(status_code=404, detail="Pharmacy not found")
        for field, value in payload.model_dump(exclude_unset=True).items():
            if field in {"shop_image_urls", "license_image_urls"}:
                setattr(pharmacy, field, serialize_json_list(value))
            else:
                setattr(pharmacy, field, value)
        self.activity_repo.log(
            pharmacy_id=pharmacy_id,
            action="Updated pharmacy profile",
            entity_type="pharmacy",
            entity_id=str(pharmacy_id),
            performed_by=user_name,
        )
        self.db.commit()
        self.db.refresh(pharmacy)
        return self._to_out(pharmacy)

    def _to_out(self, pharmacy: Pharmacy) -> schemas.PharmacyProfileOut:
        return schemas.PharmacyProfileOut(
            id=pharmacy.id,
            name=pharmacy.name,
            owner_name=pharmacy.owner_name,
            phone=pharmacy.phone,
            email=pharmacy.email,
            license_number=pharmacy.license_number,
            gst_number=pharmacy.gst_number,
            address=pharmacy.address,
            city=pharmacy.city,
            state=pharmacy.state,
            pincode=pharmacy.pincode,
            latitude=pharmacy.latitude,
            longitude=pharmacy.longitude,
            working_hours=pharmacy.working_hours,
            shop_image_urls=deserialize_json_list(pharmacy.shop_image_urls),
            license_image_urls=deserialize_json_list(pharmacy.license_image_urls),
            verification_doc_urls=deserialize_json_list(pharmacy.verification_doc_urls),
        )
