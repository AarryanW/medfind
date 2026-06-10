from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List
from app.db.database import get_db
from app.models import models
from app.schemas import schemas

router = APIRouter(prefix="/medicine", tags=["medicine"])

@router.get("/search", response_model=List[schemas.MedicineOut])
def search_medicine(q: str = Query(..., description="Query string to search name or generic name"), db: Session = Depends(get_db)):
    # Query using ILIKE on name and generic_name
    results = db.query(models.Medicine).filter(
        (models.Medicine.name.ilike(f"%{q}%")) |
        (models.Medicine.generic_name.ilike(f"%{q}%"))
    ).all()
    return results
