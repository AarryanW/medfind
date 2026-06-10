from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from uuid import UUID
from typing import List
from app.db.database import get_db
from app.models import models
from app.schemas import schemas
from app.core.utils import haversine
from app.api.auth import require_admin

router = APIRouter(prefix="/pharmacy", tags=["pharmacy"])

@router.post("/register", response_model=schemas.PharmacyOut)
def register_pharmacy(
    pharmacy_in: schemas.PharmacyCreate,
    current_user: models.User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    if current_user.pharmacy_id is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Admin is already associated with a pharmacy"
        )
        
    db_pharmacy = models.Pharmacy(
        name=pharmacy_in.name,
        address=pharmacy_in.address,
        latitude=pharmacy_in.latitude,
        longitude=pharmacy_in.longitude,
        phone=pharmacy_in.phone,
        license_number=pharmacy_in.license_number
    )
    db.add(db_pharmacy)
    db.commit()
    db.refresh(db_pharmacy)
    
    # Associate current admin user with this pharmacy
    current_user.pharmacy_id = db_pharmacy.id
    db.add(current_user)
    db.commit()
    
    return db_pharmacy

@router.get("/nearby", response_model=List[schemas.NearbyPharmacyResponse])
def nearby_pharmacies(
    lat: float = Query(..., description="User latitude"),
    lon: float = Query(..., description="User longitude"),
    medicine: str = Query(..., description="Medicine query string"),
    radius: float = Query(5.0, description="Radius in km"),
    db: Session = Depends(get_db)
):
    # 1. Find all inventory rows where medicine name or generic name matches query, and quantity > 0
    inventory_items = db.query(models.Inventory).join(models.Medicine).filter(
        (models.Medicine.name.ilike(f"%{medicine}%") | models.Medicine.generic_name.ilike(f"%{medicine}%")),
        models.Inventory.quantity > 0
    ).all()
    
    pharmacies_map = {}
    
    # 2 & 3. For each matching pharmacy, calculate distance and filter by radius
    for item in inventory_items:
        pharmacy = item.pharmacy
        if not pharmacy:
            continue
        dist = haversine(lat, lon, pharmacy.latitude, pharmacy.longitude)
        if dist <= radius:
            p_id = pharmacy.id
            if p_id not in pharmacies_map:
                pharmacies_map[p_id] = {
                    "pharmacy_id": p_id,
                    "name": pharmacy.name,
                    "address": pharmacy.address,
                    "phone": pharmacy.phone,
                    "distance_km": round(dist, 2),
                    "available": True,
                    "quantity": 0
                }
            pharmacies_map[p_id]["quantity"] += item.quantity
            
    # 4. Convert map to list and sort by distance ascending
    results = list(pharmacies_map.values())
    results.sort(key=lambda x: x["distance_km"])
    return results

@router.get("/{id}", response_model=schemas.PharmacyOut)
def get_pharmacy(id: UUID, db: Session = Depends(get_db)):
    pharmacy = db.query(models.Pharmacy).filter(models.Pharmacy.id == id).first()
    if not pharmacy:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Pharmacy not found"
        )
    return pharmacy

@router.put("/update", response_model=schemas.PharmacyOut)
def update_pharmacy(
    pharmacy_in: schemas.PharmacyUpdate,
    current_user: models.User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    if current_user.pharmacy_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No pharmacy registered for this admin"
        )
        
    pharmacy = db.query(models.Pharmacy).filter(models.Pharmacy.id == current_user.pharmacy_id).first()
    if not pharmacy:
        raise HTTPException(
            status_code=status.HTTP_444_NOT_FOUND,
            detail="Associated pharmacy not found"
        )
        
    pharmacy.address = pharmacy_in.address
    pharmacy.phone = pharmacy_in.phone
    pharmacy.license_number = pharmacy_in.license_number
    
    db.add(pharmacy)
    db.commit()
    db.refresh(pharmacy)
    return pharmacy
