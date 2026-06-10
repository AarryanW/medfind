import os
import sys
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from sqlalchemy.orm import Session

from app.core import security
from app.core.utils import compute_inventory_status
from app.db.database import Base, SessionLocal, engine
from app.models.models import (
    ActivityLog,
    BillingRecord,
    BillingStatus,
    CustomerRequest,
    InventoryItem,
    Medicine,
    Pharmacy,
    RequestStatus,
    SearchLog,
    Stock,
    StockHistory,
    StockActionType,
    User,
)


def seed_db():
    print("Initializing MedFind Database Seeder...")
    Base.metadata.create_all(bind=engine)

    db: Session = SessionLocal()
    try:
        if db.query(User).first():
            print("Database already contains data. Skipping seeding.")
            return

        medicines_data = [
            {"name": "Dolo 650", "generic_name": "Paracetamol", "brand_name": "Dolo", "manufacturer": "Micro Labs Ltd", "strength": "650mg", "category": "Analgesic"},
            {"name": "Crocin Pain Relief", "generic_name": "Paracetamol + Caffeine", "brand_name": "Crocin", "manufacturer": "GlaxoSmithKline", "strength": "650mg/50mg", "category": "Analgesic"},
            {"name": "Azithromycin 500", "generic_name": "Azithromycin", "brand_name": "Azithral", "manufacturer": "Cipla Ltd", "strength": "500mg", "category": "Antibiotic", "prescription_required": True},
            {"name": "Pantoprazole 40", "generic_name": "Pantoprazole", "brand_name": "Pan-D", "manufacturer": "Alkem Laboratories", "strength": "40mg", "category": "Antacid"},
            {"name": "Metformin 500", "generic_name": "Metformin Hydrochloride", "brand_name": "Glycomet", "manufacturer": "Abbott Healthcare", "strength": "500mg", "category": "Antidiabetic", "prescription_required": True},
            {"name": "Cetirizine 10mg", "generic_name": "Cetirizine Hydrochloride", "brand_name": "Alerid", "manufacturer": "Dr. Reddy's", "strength": "10mg", "category": "Antihistamine"},
            {"name": "Amoxicillin 500", "generic_name": "Amoxicillin", "brand_name": "Mox", "manufacturer": "Mankind Pharma", "strength": "500mg", "category": "Antibiotic", "prescription_required": True},
            {"name": "Omeprazole 20mg", "generic_name": "Omeprazole", "brand_name": "Omez", "manufacturer": "Sandoz", "strength": "20mg", "category": "Antacid"},
            {"name": "Atorvastatin 10mg", "generic_name": "Atorvastatin Calcium", "brand_name": "Atorva", "manufacturer": "Zydus Cadila", "strength": "10mg", "category": "Statin", "prescription_required": True},
            {"name": "Vitamin D3", "generic_name": "Cholecalciferol", "brand_name": "Calcirol", "manufacturer": "USV Pvt Ltd", "strength": "60K IU", "category": "Supplement"},
        ]

        db_medicines = []
        for med in medicines_data:
            db_med = Medicine(**med)
            db.add(db_med)
            db_medicines.append(db_med)
        db.commit()

        pharmacy = Pharmacy(
            name="ABC Medicos",
            owner_name="Rohan Sharma",
            address="Sector 14 Market, Gurugram, Haryana 122001",
            city="Gurugram",
            state="Haryana",
            pincode="122001",
            latitude=28.4735,
            longitude=77.0425,
            phone="9876543210",
            email="admin@medfind.com",
            license_number="DL-14-123456",
            gst_number="06AABCU9603R1ZM",
            working_hours="9:00 AM - 10:00 PM",
        )
        db.add(pharmacy)
        db.commit()
        db.refresh(pharmacy)

        admin = User(
            name="Rohan Sharma",
            email="admin@medfind.com",
            phone="9876543210",
            password=security.get_password_hash("Admin@123"),
            role="admin",
            pharmacy_id=pharmacy.id,
        )
        db.add(admin)
        db.commit()

        quantities = [45, 8, 50, 3, 12, 15, 7, 25, 60, 4]
        expiry = date.today() + timedelta(days=365)

        for idx, qty in enumerate(quantities):
            med = db_medicines[idx]
            status = compute_inventory_status(qty, expiry)
            item = InventoryItem(
                pharmacy_id=pharmacy.id,
                medicine_id=med.id,
                batch_number=f"BATCH-{idx + 1:03d}",
                expiry_date=expiry,
                quantity=qty,
                mrp=Decimal("50.00") + idx * 10,
                gst=Decimal("12.00"),
                in_stock=qty > 0,
                status=status,
            )
            db.add(item)
            db.flush()
            stock = Stock(
                pharmacy_id=pharmacy.id,
                inventory_item_id=item.id,
                current_quantity=qty,
                available_quantity=qty,
                reserved_quantity=0,
                low_stock_threshold=10,
                status=status,
            )
            db.add(stock)
            db.add(
                StockHistory(
                    pharmacy_id=pharmacy.id,
                    inventory_item_id=item.id,
                    medicine_name=med.name,
                    action_type=StockActionType.ADDED,
                    previous_quantity=0,
                    updated_quantity=qty,
                    difference=qty,
                    updated_by="Rohan Sharma",
                    remarks="Initial seed data",
                )
            )

        billing_data = [
            ("INV-001", "Amit Kumar", "Dolo 650 x2", 2, Decimal("120.00"), "UPI", BillingStatus.PAID),
            ("INV-002", "Priya Singh", "Azithromycin 500 x1", 1, Decimal("85.50"), "Cash", BillingStatus.PAID),
            ("INV-003", "Rajesh Verma", "Metformin 500 x3", 3, Decimal("210.00"), "Card", BillingStatus.PENDING),
            ("INV-004", "Sneha Patel", "Cetirizine 10mg x2", 2, Decimal("60.00"), "UPI", BillingStatus.PAID),
            ("INV-005", "Vikram Mehta", "Vitamin D3 x1", 1, Decimal("150.00"), "Cash", BillingStatus.CANCELLED),
        ]
        for inv_num, cust, meds, qty, amt, method, stat in billing_data:
            db.add(
                BillingRecord(
                    pharmacy_id=pharmacy.id,
                    invoice_number=inv_num,
                    customer_name=cust,
                    medicines=meds,
                    quantity=qty,
                    amount=amt,
                    payment_method=method,
                    status=stat,
                )
            )

        requests_data = [
            ("Anil Joshi", "9988776655", "Sector 15, Gurugram", "Dolo 650", "Dolo", 2, RequestStatus.PENDING),
            ("Meera Das", "9876512345", "DLF Phase 2", "Azithromycin 500", "Azithral", 1, RequestStatus.ACCEPTED),
            ("Karan Malhotra", "9123456789", "Sohna Road", "Metformin 500", "Glycomet", 3, RequestStatus.FULFILLED),
            ("Divya Nair", "9012345678", "Palam Vihar", "Crocin Pain Relief", "Crocin", 1, RequestStatus.REJECTED),
        ]
        for name, phone, addr, med, brand, qty, stat in requests_data:
            db.add(
                CustomerRequest(
                    pharmacy_id=pharmacy.id,
                    customer_name=name,
                    phone_number=phone,
                    address=addr,
                    medicine_name=med,
                    brand=brand,
                    quantity=qty,
                    status=stat,
                )
            )

        for med in ["Dolo 650", "Paracetamol", "Azithromycin", "Metformin", "Cetirizine"]:
            for _ in range(3):
                db.add(SearchLog(pharmacy_id=pharmacy.id, query=med, medicine_name=med))

        db.add(
            ActivityLog(
                pharmacy_id=pharmacy.id,
                action="Seeded initial inventory",
                entity_type="system",
                performed_by="System",
            )
        )
        db.commit()
        print("Seeding completed successfully.")
        print("Login: admin@medfind.com / Admin@123")

    except Exception as e:
        db.rollback()
        print(f"Seeding failed: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_db()
