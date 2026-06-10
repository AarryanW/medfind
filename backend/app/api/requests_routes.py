from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.auth.dependencies import require_pharmacy
from app.db.database import get_db
from app.models.models import CustomerRequest, RequestStatus, User
from app.schemas import schemas
from app.services.repositories import ActivityRepository

router = APIRouter(prefix="/requests", tags=["Customer Requests"])


@router.get("", response_model=schemas.CustomerRequestListResponse)
def list_requests(
    search: str | None = None,
    status: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(require_pharmacy),
    db: Session = Depends(get_db),
):
    query = db.query(CustomerRequest).filter(CustomerRequest.pharmacy_id == current_user.pharmacy_id)
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            (CustomerRequest.customer_name.ilike(pattern)) | (CustomerRequest.medicine_name.ilike(pattern))
        )
    if status:
        query = query.filter(CustomerRequest.status == status)
    query = query.order_by(CustomerRequest.created_at.desc())
    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    return schemas.CustomerRequestListResponse(
        items=[
            schemas.CustomerRequestOut(
                id=i.id,
                customer_name=i.customer_name,
                phone_number=i.phone_number,
                address=i.address,
                medicine_name=i.medicine_name,
                brand=i.brand,
                quantity=i.quantity,
                prescription_image_url=i.prescription_image_url,
                status=i.status.value if hasattr(i.status, "value") else str(i.status),
                created_at=i.created_at,
            )
            for i in items
        ],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.put("/{request_id}", response_model=schemas.CustomerRequestOut)
def update_request(
    request_id: UUID,
    payload: schemas.CustomerRequestUpdate,
    current_user: User = Depends(require_pharmacy),
    db: Session = Depends(get_db),
):
    record = (
        db.query(CustomerRequest)
        .filter(CustomerRequest.id == request_id, CustomerRequest.pharmacy_id == current_user.pharmacy_id)
        .first()
    )
    if not record:
        raise HTTPException(status_code=404, detail="Request not found")
    try:
        record.status = RequestStatus(payload.status)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid status value")
    ActivityRepository(db).log(
        pharmacy_id=current_user.pharmacy_id,
        action=f"Updated request status to {payload.status}",
        entity_type="request",
        entity_id=str(request_id),
        performed_by=current_user.name,
    )
    db.commit()
    db.refresh(record)
    return schemas.CustomerRequestOut(
        id=record.id,
        customer_name=record.customer_name,
        phone_number=record.phone_number,
        address=record.address,
        medicine_name=record.medicine_name,
        brand=record.brand,
        quantity=record.quantity,
        prescription_image_url=record.prescription_image_url,
        status=record.status.value,
        created_at=record.created_at,
    )
