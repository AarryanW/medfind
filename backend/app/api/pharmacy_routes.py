from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.auth.dependencies import require_pharmacy
from app.db.database import get_db
from app.models.models import User
from app.schemas import schemas
from app.services.business_services import PharmacyService
from app.services.repositories import MedicineRepository

router = APIRouter(prefix="/pharmacy", tags=["Pharmacy"])


@router.get("/profile", response_model=schemas.PharmacyProfileOut)
def get_profile(
    current_user: User = Depends(require_pharmacy),
    db: Session = Depends(get_db),
):
    return PharmacyService(db).get_profile(current_user.pharmacy_id)


@router.put("/profile", response_model=schemas.PharmacyProfileOut)
def update_profile(
    payload: schemas.PharmacyProfileUpdate,
    current_user: User = Depends(require_pharmacy),
    db: Session = Depends(get_db),
):
    return PharmacyService(db).update_profile(current_user.pharmacy_id, payload, current_user.name)


@router.get("/medicines/search", response_model=list[schemas.MedicineOut])
def search_medicines(
    q: str = Query(..., min_length=1),
    limit: int = Query(default=10, ge=1, le=50),
    db: Session = Depends(get_db),
):
    return MedicineRepository(db).search(q, limit=limit)
