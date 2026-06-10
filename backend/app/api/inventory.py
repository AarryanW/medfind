import logging
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.sql import func
from typing import List
import firebase_admin
from firebase_admin import credentials, messaging

from app.db.database import get_db
from app.models import models
from app.schemas import schemas
from app.api.auth import get_current_user, require_admin

router = APIRouter(prefix="/inventory", tags=["inventory"])
logger = logging.getLogger("uvicorn")

# Initialize Firebase Admin SDK safely
firebase_app = None
try:
    # Use default credentials (from environment variable GOOGLE_APPLICATION_CREDENTIALS)
    # or it will try to resolve automatically.
    firebase_app = firebase_admin.initialize_app()
    logger.info("Firebase Admin initialized successfully.")
except Exception as e:
    logger.warning(f"Firebase Admin SDK initialization skipped/failed: {e}. Notification triggers will fallback to console logging.")

def send_low_stock_notification(db: Session, pharmacy_id, medicine_name: str, quantity: int):
    # Retrieve all device tokens associated with admin users for this pharmacy
    tokens = db.query(models.DeviceToken.token).join(models.User).filter(
        models.User.pharmacy_id == pharmacy_id
    ).all()
    token_list = [t[0] for t in tokens]
    
    if not token_list:
        logger.info(f"Low Stock Alert: No device tokens registered for pharmacy admin of pharmacy_id {pharmacy_id}.")
        return

    message_body = f"⚠️ Low stock: {medicine_name} has only {quantity} units left"
    logger.info(f"FCM Notification dispatch queued for {len(token_list)} device(s): {message_body}")

    if firebase_app:
        try:
            # Send notification using MulticastMessage
            message = messaging.MulticastMessage(
                notification=messaging.Notification(
                    title="Low Stock Warning",
                    body=message_body
                ),
                tokens=token_list
            )
            response = messaging.send_each_for_multicast(message)
            logger.info(f"FCM Send report - Successful: {response.success_count}, Failed: {response.failure_count}")
        except Exception as e:
            logger.error(f"FCM push failed: {e}")
    else:
        logger.info(f"[MOCK FCM] (Firebase key not configured) Message logged: {message_body}")

@router.post("/add", response_model=schemas.InventoryOut, status_code=status.HTTP_201_CREATED)
def add_inventory(
    inv_in: schemas.InventoryCreate,
    current_user: models.User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    # Verify the medicine exists
    medicine = db.query(models.Medicine).filter(models.Medicine.id == inv_in.medicine_id).first()
    if not medicine:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Medicine not found"
        )
    
    # Verify the pharmacy exists
    pharmacy = db.query(models.Pharmacy).filter(models.Pharmacy.id == inv_in.pharmacy_id).first()
    if not pharmacy:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Pharmacy not found"
        )

    # Check if inventory entry already exists
    inventory = db.query(models.Inventory).filter(
        models.Inventory.pharmacy_id == inv_in.pharmacy_id,
        models.Inventory.medicine_id == inv_in.medicine_id
    ).first()

    if inventory:
        inventory.quantity += inv_in.quantity
        inventory.updated_at = func.now()
    else:
        inventory = models.Inventory(
            pharmacy_id=inv_in.pharmacy_id,
            medicine_id=inv_in.medicine_id,
            quantity=inv_in.quantity
        )
        db.add(inventory)

    db.commit()
    db.refresh(inventory)
    
    # Check if this new addition results in low stock (e.g. quantity is added but still < 10)
    if inventory.quantity < 10:
        send_low_stock_notification(db, inventory.pharmacy_id, medicine.name, inventory.quantity)

    return inventory

@router.put("/update", response_model=schemas.InventoryOut)
def update_inventory(
    inv_in: schemas.InventoryUpdate,
    current_user: models.User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    # Find inventory item
    inventory = db.query(models.Inventory).filter(models.Inventory.id == inv_in.inventory_id).first()
    if not inventory:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Inventory record not found"
        )

    # Ensure admin user manages this pharmacy
    if current_user.pharmacy_id != inventory.pharmacy_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to manage this pharmacy's inventory"
        )

    old_quantity = inventory.quantity
    inventory.quantity = inv_in.quantity
    inventory.updated_at = func.now()

    db.add(inventory)
    db.commit()
    db.refresh(inventory)

    # Check if quantity drops below 10
    if inventory.quantity < 10:
        send_low_stock_notification(db, inventory.pharmacy_id, inventory.medicine.name, inventory.quantity)

    return inventory

@router.delete("/delete", status_code=status.HTTP_200_OK)
def delete_inventory(
    inv_in: schemas.InventoryDelete,
    current_user: models.User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    inventory = db.query(models.Inventory).filter(models.Inventory.id == inv_in.inventory_id).first()
    if not inventory:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Inventory record not found"
        )

    # Ensure admin user manages this pharmacy
    if current_user.pharmacy_id != inventory.pharmacy_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to manage this pharmacy's inventory"
        )

    db.delete(inventory)
    db.commit()
    return {"status": "success", "message": "Inventory record deleted successfully"}

@router.get("/list", response_model=List[schemas.InventoryOut])
def list_inventory(
    current_user: models.User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    if current_user.pharmacy_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No pharmacy registered for this admin"
        )
    
    inventories = db.query(models.Inventory).filter(
        models.Inventory.pharmacy_id == current_user.pharmacy_id
    ).all()
    return inventories

@router.get("/low-stock", response_model=List[schemas.InventoryOut])
def list_low_stock(
    current_user: models.User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    if current_user.pharmacy_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No pharmacy registered for this admin"
        )
        
    low_stock_items = db.query(models.Inventory).filter(
        models.Inventory.pharmacy_id == current_user.pharmacy_id,
        models.Inventory.quantity < 10
    ).all()
    return low_stock_items

@router.post("/device-token", status_code=status.HTTP_200_OK)
def register_device_token(
    token_in: schemas.DeviceTokenCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Check if the device token already exists
    db_token = db.query(models.DeviceToken).filter(models.DeviceToken.token == token_in.token).first()
    if db_token:
        # Update owner user
        db_token.user_id = current_user.id
        db_token.updated_at = func.now()
    else:
        db_token = models.DeviceToken(
            user_id=current_user.id,
            token=token_in.token
        )
        db.add(db_token)
        
    db.commit()
    return {"status": "success", "message": "FCM device token registered"}
