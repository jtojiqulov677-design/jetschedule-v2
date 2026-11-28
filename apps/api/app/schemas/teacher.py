import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field

from app.models.teacher import EmploymentType


# --- Teacher ---
class TeacherCreate(BaseModel):
    school_id: uuid.UUID
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    patronymic: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    photo_url: Optional[str] = None
    employment_type: EmploymentType = EmploymentType.full_time
    max_hours_per_day: int = 6
    max_hours_per_week: int = 30


class TeacherUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    patronymic: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    photo_url: Optional[str] = None
    employment_type: Optional[EmploymentType] = None
    max_hours_per_day: Optional[int] = None
    max_hours_per_week: Optional[int] = None
    is_active: Optional[bool] = None


class TeacherResponse(BaseModel):
    id: uuid.UUID
    school_id: uuid.UUID
    first_name: str
    last_name: str
    patronymic: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    photo_url: Optional[str] = None
    employment_type: EmploymentType
    max_hours_per_day: int
    max_hours_per_week: int
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class TeacherBulkCreate(BaseModel):
    teachers: list
