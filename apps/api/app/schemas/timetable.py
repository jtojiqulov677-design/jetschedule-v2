import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field

from app.models.timetable import SolverStrategy, TimetableStatus


class TimetableCreate(BaseModel):
    school_id: uuid.UUID
    academic_year_id: uuid.UUID
    term_id: uuid.UUID
    name: str = Field(..., max_length=255)
    bell_schedule_id: uuid.UUID
    solver_strategy: Optional[SolverStrategy] = None


class TimetableUpdate(BaseModel):
    name: Optional[str] = None
    status: Optional[TimetableStatus] = None
    bell_schedule_id: Optional[uuid.UUID] = None
    solver_strategy: Optional[SolverStrategy] = None
    is_active: Optional[bool] = None


class TimetableResponse(BaseModel):
    id: uuid.UUID
    school_id: uuid.UUID
    academic_year_id: uuid.UUID
    term_id: uuid.UUID
    name: str
    status: TimetableStatus
    bell_schedule_id: uuid.UUID
    solver_strategy: Optional[SolverStrategy] = None
    score: Optional[float] = None
    generation_time_seconds: Optional[float] = None
    is_active: bool
    created_by_id: Optional[uuid.UUID] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class TimetableGenerate(BaseModel):
    solver_strategy: SolverStrategy = SolverStrategy.A
