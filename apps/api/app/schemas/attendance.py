import uuid
from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel, Field

from app.models.attendance import AttendanceStatus


class AttendanceRecordCreate(BaseModel):
    school_id: uuid.UUID
    date: date
    timetable_slot_id: Optional[uuid.UUID] = None
    class_group_id: uuid.UUID
    subject_id: uuid.UUID
    teacher_id: uuid.UUID
    period_order: int = Field(..., ge=1, le=20)
    student_name: str = Field(..., max_length=255)
    status: AttendanceStatus
    notes: Optional[str] = None
    recorded_by_id: Optional[uuid.UUID] = None


class AttendanceRecordUpdate(BaseModel):
    status: Optional[AttendanceStatus] = None
    notes: Optional[str] = None


class AttendanceRecordResponse(BaseModel):
    id: uuid.UUID
    school_id: uuid.UUID
    date: date
    timetable_slot_id: Optional[uuid.UUID] = None
    class_group_id: uuid.UUID
    subject_id: uuid.UUID
    teacher_id: uuid.UUID
    period_order: int
    student_name: str
    status: AttendanceStatus
    notes: Optional[str] = None
    recorded_by_id: Optional[uuid.UUID] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class AttendanceBulkCreate(BaseModel):
    records: List[AttendanceRecordCreate]


class AttendanceStatsResponse(BaseModel):
    total_records: int
    present_count: int
    absent_count: int
    late_count: int
    excused_count: int
    present_percentage: float
    absent_percentage: float
    late_percentage: float
    excused_percentage: float
