import uuid
from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel, Field


# --- Term ---
class TermCreate(BaseModel):
    name: str = Field(..., max_length=50)
    start_date: date
    end_date: date
    order_num: int


class TermUpdate(BaseModel):
    name: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    order_num: Optional[int] = None


class TermResponse(BaseModel):
    id: uuid.UUID
    academic_year_id: uuid.UUID
    name: str
    start_date: date
    end_date: date
    order_num: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# --- Academic Year ---
class AcademicYearCreate(BaseModel):
    school_id: uuid.UUID
    name: str = Field(..., max_length=50)
    start_date: date
    end_date: date
    is_current: bool = False


class AcademicYearUpdate(BaseModel):
    name: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    is_current: Optional[bool] = None


class AcademicYearResponse(BaseModel):
    id: uuid.UUID
    school_id: uuid.UUID
    name: str
    start_date: date
    end_date: date
    is_current: bool
    terms: List[TermResponse] = []
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
