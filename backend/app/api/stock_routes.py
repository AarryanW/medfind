from math import ceil

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.auth.dependencies import require_pharmacy
from app.db.database import get_db
from app.models.models import User
from app.schemas import schemas
from app.services.repositories import StockHistoryRepository, StockRepository

router = APIRouter(prefix="/stock", tags=["Stock"])


@router.get("", response_model=list[schemas.StockOut])
def list_stock(
    current_user: User = Depends(require_pharmacy),
    db: Session = Depends(get_db),
):
    stocks = StockRepository(db).list_by_pharmacy(current_user.pharmacy_id)
    result = []
    for stock in stocks:
        med_name = stock.inventory_item.medicine.name if stock.inventory_item and stock.inventory_item.medicine else "Unknown"
        result.append(
            schemas.StockOut(
                id=stock.id,
                inventory_item_id=stock.inventory_item_id,
                medicine_name=med_name,
                current_quantity=stock.current_quantity,
                available_quantity=stock.available_quantity,
                reserved_quantity=stock.reserved_quantity,
                low_stock_threshold=stock.low_stock_threshold,
                status=stock.status.value if hasattr(stock.status, "value") else str(stock.status),
                updated_at=stock.updated_at,
            )
        )
    return result


@router.get("/history", response_model=schemas.StockHistoryListResponse)
def stock_history(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(require_pharmacy),
    db: Session = Depends(get_db),
):
    repo = StockHistoryRepository(db)
    items, total = repo.list_paginated(current_user.pharmacy_id, page=page, page_size=page_size)
    return schemas.StockHistoryListResponse(
        items=[
            schemas.StockHistoryOut(
                id=i.id,
                medicine_name=i.medicine_name,
                action_type=i.action_type.value if hasattr(i.action_type, "value") else str(i.action_type),
                previous_quantity=i.previous_quantity,
                updated_quantity=i.updated_quantity,
                difference=i.difference,
                updated_by=i.updated_by,
                remarks=i.remarks,
                created_at=i.created_at,
            )
            for i in items
        ],
        total=total,
        page=page,
        page_size=page_size,
    )
