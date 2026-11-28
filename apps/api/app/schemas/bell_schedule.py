import uuid
from datetime import datetime, time
from typing import List, Optional

from pydantic import BaseModel, Field


# --- Period ---
class PeriodCreate(BaseModel):
    order_num: int
    start_time: time
    end_time: time
    period_type: str  # 'lesson', 'break', 'lunch'
    label: Optional[str] = None


class PeriodUpdate(BaseModel):
    order_num: Optional[int] = None
    start_time: Optional[time] = None
    end_time: Optional[time] = None
    period_type: Optional[str] = None
    label: Optional[str] = None


class PeriodResponse(BaseModel):
    id: uuid.UUID
    bell_schedule_id: uuid.UUID
    order_num: int
    start_time: time
    end_time: time
    period_type: str
    label: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# --- Bell Schedule ---
class BellScheduleCreate(BaseModel):
    school_id: uuid.UUID
    name: str = Field(..., max_length=100)
    is_default: bool = False


class BellScheduleUpdate(BaseModel):
    name: Optional[str] = None
    is_default: Optional[bool] = None


class BellScheduleResponse(BaseModel):
    id: uuid.UUID
    school_id: uuid.UUID
    name: str
    is_default: bool
    periods: List[PeriodResponse] = []
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
