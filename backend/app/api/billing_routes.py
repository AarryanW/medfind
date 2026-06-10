from math import ceil

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.auth.dependencies import require_pharmacy
from app.core.utils import decimal_to_float
from app.db.database import get_db
from app.models.models import BillingRecord, BillingStatus, User
from app.schemas import schemas

router = APIRouter(prefix="/billing", tags=["Billing"])


@router.get("", response_model=schemas.BillingListResponse)
def list_billing(
    search: str | None = None,
    status: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(require_pharmacy),
    db: Session = Depends(get_db),
):
    query = db.query(BillingRecord).filter(BillingRecord.pharmacy_id == current_user.pharmacy_id)
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            (BillingRecord.invoice_number.ilike(pattern)) | (BillingRecord.customer_name.ilike(pattern))
        )
    if status:
        query = query.filter(BillingRecord.status == status)
    query = query.order_by(BillingRecord.created_at.desc())
    total = query.count()
    records = query.offset((page - 1) * page_size).limit(page_size).all()
    return schemas.BillingListResponse(
        items=[
            schemas.BillingOut(
                id=r.id,
                invoice_number=r.invoice_number,
                customer_name=r.customer_name,
                medicines=r.medicines,
                quantity=r.quantity,
                amount=decimal_to_float(r.amount),
                payment_method=r.payment_method,
                status=r.status.value if hasattr(r.status, "value") else str(r.status),
                created_at=r.created_at,
            )
            for r in records
        ],
        total=total,
        page=page,
        page_size=page_size,
    )
