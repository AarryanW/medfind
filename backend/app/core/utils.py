from datetime import date
from decimal import Decimal

from app.models.models import InventoryStatus


def haversine(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate distance in km between two coordinates."""
    from math import radians, sin, cos, sqrt, atan2

    r = 6371
    dlat = radians(lat2 - lat1)
    dlon = radians(lon2 - lon1)
    a = sin(dlat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon / 2) ** 2
    return r * 2 * atan2(sqrt(a), sqrt(1 - a))


def compute_inventory_status(quantity: int, expiry_date: date, threshold: int = 10) -> InventoryStatus:
    if expiry_date and expiry_date < date.today():
        return InventoryStatus.EXPIRED
    if quantity <= 0:
        return InventoryStatus.OUT_OF_STOCK
    if quantity < threshold:
        return InventoryStatus.LOW_STOCK
    return InventoryStatus.IN_STOCK


def serialize_json_list(items: list[str] | None) -> str | None:
    if not items:
        return None
    import json
    return json.dumps(items)


def deserialize_json_list(value: str | None) -> list[str]:
    if not value:
        return []
    import json
    try:
        result = json.loads(value)
        return result if isinstance(result, list) else []
    except json.JSONDecodeError:
        return []


def decimal_to_float(value: Decimal | float | int | None) -> float:
    if value is None:
        return 0.0
    return float(value)
