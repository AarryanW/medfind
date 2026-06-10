from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth.dependencies import require_pharmacy
from app.db.database import get_db
from app.models.models import User
from app.schemas import schemas
from app.services.business_services import AnalyticsService, DashboardService

router = APIRouter(tags=["Dashboard & Analytics"])


@router.get("/dashboard", response_model=schemas.DashboardResponse)
def get_dashboard(
    current_user: User = Depends(require_pharmacy),
    db: Session = Depends(get_db),
):
    return DashboardService(db).get_dashboard(current_user.pharmacy_id)


@router.get("/analytics/demand", response_model=schemas.DemandAnalyticsResponse)
def get_demand_analytics(
    current_user: User = Depends(require_pharmacy),
    db: Session = Depends(get_db),
):
    return AnalyticsService(db).get_demand_analytics(current_user.pharmacy_id)
