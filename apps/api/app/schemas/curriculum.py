import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel


# --- Curriculum Entry ---
class CurriculumEntryCreate(BaseModel):
    school_id: uuid.UUID
    academic_year_id: uuid.UUID
    class_group_id: uuid.UUID
    subject_id: uuid.UUID
    teacher_id: uuid.UUID
    hours_per_week: int
    lesson_duration: int = 1
    preferred_room_id: Optional[uuid.UUID] = None
    requires_room_type: Optional[str] = None
    student_group_id: Optional[uuid.UUID] = None


class CurriculumEntryUpdate(BaseModel):
    subject_id: Optional[uuid.UUID] = None
    teacher_id: Optional[uuid.UUID] = None
    hours_per_week: Optional[int] = None
    lesson_duration: Optional[int] = None
    preferred_room_id: Optional[uuid.UUID] = None
    requires_room_type: Optional[str] = None
    student_group_id: Optional[uuid.UUID] = None


class CurriculumEntryResponse(BaseModel):
    id: uuid.UUID
    school_id: uuid.UUID
    academic_year_id: uuid.UUID
    class_group_id: uuid.UUID
    subject_id: uuid.UUID
    teacher_id: uuid.UUID
    hours_per_week: int
    lesson_duration: int
    preferred_room_id: Optional[uuid.UUID] = None
    requires_room_type: Optional[str] = None
    student_group_id: Optional[uuid.UUID] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
