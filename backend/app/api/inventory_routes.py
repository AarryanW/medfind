import csv
import io
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.auth.dependencies import require_pharmacy
from app.db.database import get_db
from app.models.models import User
from app.schemas import schemas
from app.services.business_services import InventoryService

router = APIRouter(prefix="/inventory", tags=["Inventory"])


@router.get("", response_model=schemas.InventoryListResponse)
def list_inventory(
    search: str | None = None,
    status: str | None = None,
    sort_by: str = Query(default="updated_at"),
    sort_order: str = Query(default="desc", pattern="^(asc|desc)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(require_pharmacy),
    db: Session = Depends(get_db),
):
    return InventoryService(db).list_items(
        current_user.pharmacy_id,
        search=search,
        status=status,
        sort_by=sort_by,
        sort_order=sort_order,
        page=page,
        page_size=page_size,
    )


@router.post("", response_model=schemas.InventoryOut, status_code=201)
def create_inventory(
    payload: schemas.InventoryCreate,
    current_user: User = Depends(require_pharmacy),
    db: Session = Depends(get_db),
):
    return InventoryService(db).create(current_user.pharmacy_id, payload, current_user.name)


@router.put("/{item_id}", response_model=schemas.InventoryOut)
def update_inventory(
    item_id: UUID,
    payload: schemas.InventoryUpdate,
    current_user: User = Depends(require_pharmacy),
    db: Session = Depends(get_db),
):
    return InventoryService(db).update(current_user.pharmacy_id, item_id, payload, current_user.name)


@router.delete("/{item_id}", response_model=schemas.MessageResponse)
def delete_inventory(
    item_id: UUID,
    current_user: User = Depends(require_pharmacy),
    db: Session = Depends(get_db),
):
    return InventoryService(db).delete(current_user.pharmacy_id, item_id, current_user.name)


@router.post("/bulk-delete", response_model=schemas.MessageResponse)
def bulk_delete_inventory(
    payload: schemas.BulkDeleteRequest,
    current_user: User = Depends(require_pharmacy),
    db: Session = Depends(get_db),
):
    return InventoryService(db).bulk_delete(current_user.pharmacy_id, payload.ids, current_user.name)


@router.get("/export/csv")
def export_inventory_csv(
    current_user: User = Depends(require_pharmacy),
    db: Session = Depends(get_db),
):
    result = InventoryService(db).list_items(current_user.pharmacy_id, page=1, page_size=10000)
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Medicine Name", "Generic Name", "Brand", "Batch", "Quantity", "MRP", "GST",
        "Expiry Date", "Status", "Updated At",
    ])
    for item in result.items:
        writer.writerow([
            item.medicine_name, item.generic_name, item.brand_name, item.batch_number,
            item.quantity, item.mrp, item.gst, item.expiry_date, item.status, item.updated_at,
        ])
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=inventory.csv"},
    )
