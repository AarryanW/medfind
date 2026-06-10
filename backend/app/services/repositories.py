from sqlalchemy.orm import Session

from app.models.models import (
    ActivityLog,
    InventoryItem,
    InventoryStatus,
    Medicine,
    Pharmacy,
    Stock,
    StockActionType,
    StockHistory,
    User,
)
from app.core.utils import compute_inventory_status


class InventoryRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, item_id, pharmacy_id) -> InventoryItem | None:
        return (
            self.db.query(InventoryItem)
            .filter(InventoryItem.id == item_id, InventoryItem.pharmacy_id == pharmacy_id)
            .first()
        )

    def list_paginated(
        self,
        pharmacy_id,
        *,
        search: str | None = None,
        status: str | None = None,
        sort_by: str = "updated_at",
        sort_order: str = "desc",
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[InventoryItem], int]:
        query = (
            self.db.query(InventoryItem)
            .join(Medicine)
            .filter(InventoryItem.pharmacy_id == pharmacy_id)
        )
        if search:
            pattern = f"%{search}%"
            query = query.filter(
                (Medicine.name.ilike(pattern))
                | (Medicine.generic_name.ilike(pattern))
                | (Medicine.brand_name.ilike(pattern))
                | (InventoryItem.batch_number.ilike(pattern))
            )
        if status:
            try:
                from app.models.models import InventoryStatus
                status_enum = InventoryStatus(status)
                query = query.filter(InventoryItem.status == status_enum)
            except ValueError:
                pass

        sort_column = getattr(InventoryItem, sort_by, InventoryItem.updated_at)
        query = query.order_by(sort_column.desc() if sort_order == "desc" else sort_column.asc())
        total = query.count()
        items = query.offset((page - 1) * page_size).limit(page_size).all()
        return items, total

    def create(self, item: InventoryItem) -> InventoryItem:
        self.db.add(item)
        self.db.flush()
        return item

    def delete(self, item: InventoryItem) -> None:
        self.db.delete(item)

    def bulk_delete(self, ids: list, pharmacy_id) -> int:
        count = (
            self.db.query(InventoryItem)
            .filter(InventoryItem.id.in_(ids), InventoryItem.pharmacy_id == pharmacy_id)
            .delete(synchronize_session=False)
        )
        return count


class StockRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_or_create_for_inventory(self, inventory_item: InventoryItem, threshold: int) -> Stock:
        stock = (
            self.db.query(Stock)
            .filter(Stock.inventory_item_id == inventory_item.id)
            .first()
        )
        if stock:
            return stock
        stock = Stock(
            pharmacy_id=inventory_item.pharmacy_id,
            inventory_item_id=inventory_item.id,
            current_quantity=inventory_item.quantity,
            available_quantity=inventory_item.quantity,
            reserved_quantity=0,
            low_stock_threshold=threshold,
            status=inventory_item.status,
        )
        self.db.add(stock)
        self.db.flush()
        return stock

    def sync_from_inventory(self, inventory_item: InventoryItem, threshold: int) -> Stock:
        stock = self.get_or_create_for_inventory(inventory_item, threshold)
        stock.current_quantity = inventory_item.quantity
        stock.available_quantity = max(inventory_item.quantity - stock.reserved_quantity, 0)
        stock.status = inventory_item.status
        return stock

    def list_by_pharmacy(self, pharmacy_id) -> list[Stock]:
        return self.db.query(Stock).filter(Stock.pharmacy_id == pharmacy_id).all()


class StockHistoryRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def create(
        self,
        *,
        pharmacy_id,
        inventory_item_id,
        medicine_name: str,
        action_type: StockActionType,
        previous_quantity: int,
        updated_quantity: int,
        updated_by: str,
        remarks: str | None = None,
    ) -> StockHistory:
        record = StockHistory(
            pharmacy_id=pharmacy_id,
            inventory_item_id=inventory_item_id,
            medicine_name=medicine_name,
            action_type=action_type,
            previous_quantity=previous_quantity,
            updated_quantity=updated_quantity,
            difference=updated_quantity - previous_quantity,
            updated_by=updated_by,
            remarks=remarks,
        )
        self.db.add(record)
        return record

    def list_paginated(self, pharmacy_id, page: int = 1, page_size: int = 20) -> tuple[list[StockHistory], int]:
        query = (
            self.db.query(StockHistory)
            .filter(StockHistory.pharmacy_id == pharmacy_id)
            .order_by(StockHistory.created_at.desc())
        )
        total = query.count()
        items = query.offset((page - 1) * page_size).limit(page_size).all()
        return items, total


class MedicineRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def search(self, query_str: str, limit: int = 10) -> list[Medicine]:
        pattern = f"%{query_str}%"
        return (
            self.db.query(Medicine)
            .filter(
                (Medicine.name.ilike(pattern))
                | (Medicine.generic_name.ilike(pattern))
                | (Medicine.brand_name.ilike(pattern))
            )
            .limit(limit)
            .all()
        )

    def get_by_id(self, medicine_id) -> Medicine | None:
        return self.db.query(Medicine).filter(Medicine.id == medicine_id).first()

    def create(self, medicine: Medicine) -> Medicine:
        self.db.add(medicine)
        self.db.flush()
        return medicine


class ActivityRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def log(
        self,
        *,
        pharmacy_id,
        action: str,
        entity_type: str,
        performed_by: str,
        entity_id: str | None = None,
    ) -> ActivityLog:
        record = ActivityLog(
            pharmacy_id=pharmacy_id,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            performed_by=performed_by,
        )
        self.db.add(record)
        return record

    def recent(self, pharmacy_id, limit: int = 10) -> list[ActivityLog]:
        return (
            self.db.query(ActivityLog)
            .filter(ActivityLog.pharmacy_id == pharmacy_id)
            .order_by(ActivityLog.created_at.desc())
            .limit(limit)
            .all()
        )
