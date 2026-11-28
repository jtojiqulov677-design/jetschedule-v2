import uuid
from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field


# --- School ---
class SchoolCreate(BaseModel):
    name: str = Field(..., max_length=255)
    slug: str = Field(..., max_length=255)
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    logo_url: Optional[str] = None
    timezone: str = "Asia/Tashkent"
    locale: str = "uz"
    week_days: List[int] = [1, 2, 3, 4, 5, 6]


class SchoolUpdate(BaseModel):
    name: Optional[str] = None
    slug: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    logo_url: Optional[str] = None
    timezone: Optional[str] = None
    locale: Optional[str] = None
    week_days: Optional[List[int]] = None
    is_active: Optional[bool] = None


class SchoolResponse(BaseModel):
    id: uuid.UUID
    name: str
    slug: str
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    logo_url: Optional[str] = None
    timezone: str
    locale: str
    week_days: List[int]
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
