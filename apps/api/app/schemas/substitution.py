import uuid
from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel, Field

from app.models.substitution import AbsenceReason, SubstitutionStatus


# --- TeacherAbsence ---
class TeacherAbsenceCreate(BaseModel):
    school_id: uuid.UUID
    teacher_id: uuid.UUID
    date: date
    reason: Optional[AbsenceReason] = None
    start_period: Optional[int] = None
    end_period: Optional[int] = None
    is_full_day: bool = True
    notes: Optional[str] = None


class TeacherAbsenceUpdate(BaseModel):
    reason: Optional[AbsenceReason] = None
    start_period: Optional[int] = None
    end_period: Optional[int] = None
    is_full_day: Optional[bool] = None
    notes: Optional[str] = None


class TeacherAbsenceResponse(BaseModel):
    id: uuid.UUID
    school_id: uuid.UUID
    teacher_id: uuid.UUID
    date: date
    reason: Optional[AbsenceReason] = None
    start_period: Optional[int] = None
    end_period: Optional[int] = None
    is_full_day: bool
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# --- Substitution ---
class SubstitutionCreate(BaseModel):
    school_id: uuid.UUID
    absence_id: uuid.UUID
    original_teacher_id: uuid.UUID
    substitute_teacher_id: Optional[uuid.UUID] = None
    timetable_slot_id: uuid.UUID
    date: date
    day_of_week: int = Field(..., ge=1, le=7)
    period_id: uuid.UUID
    class_group_id: uuid.UUID
    subject_id: uuid.UUID
    room_id: uuid.UUID
    status: SubstitutionStatus = SubstitutionStatus.pending
    notes: Optional[str] = None
    created_by_id: Optional[uuid.UUID] = None


class SubstitutionUpdate(BaseModel):
    substitute_teacher_id: Optional[uuid.UUID] = None
    status: Optional[SubstitutionStatus] = None
    notes: Optional[str] = None


class SubstitutionResponse(BaseModel):
    id: uuid.UUID
    school_id: uuid.UUID
    absence_id: uuid.UUID
    original_teacher_id: uuid.UUID
    substitute_teacher_id: Optional[uuid.UUID] = None
    timetable_slot_id: uuid.UUID
    date: date
    day_of_week: int
    period_id: uuid.UUID
    class_group_id: uuid.UUID
    subject_id: uuid.UUID
    room_id: uuid.UUID
    status: SubstitutionStatus
    notes: Optional[str] = None
    created_by_id: Optional[uuid.UUID] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# --- Suggestion ---
class SubstituteSuggestion(BaseModel):
    teacher_id: uuid.UUID
    teacher_name: str
    score: float
    reasons: List[str]


class SlotSuggestions(BaseModel):
    timetable_slot_id: uuid.UUID
    day_of_week: int
    period_id: uuid.UUID
    class_group_id: uuid.UUID
    subject_id: uuid.UUID
    suggestions: List[SubstituteSuggestion]


class SuggestRequest(BaseModel):
    absence_id: uuid.UUID


class SuggestResponse(BaseModel):
    absence_id: uuid.UUID
    slots: List[SlotSuggestions]


class AutoSubstituteRequest(BaseModel):
    absence_id: uuid.UUID


class AutoSubstituteResponse(BaseModel):
    absence_id: uuid.UUID
    substitutions_created: int
    substitutions: List[SubstitutionResponse]
