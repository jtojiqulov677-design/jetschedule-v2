import uuid
from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel, Field

from app.models.grade import GradeType


# --- Grade Schemas ---

class GradeCreate(BaseModel):
    school_id: uuid.UUID
    class_group_id: uuid.UUID
    subject_id: uuid.UUID
    teacher_id: uuid.UUID
    student_name: str = Field(..., max_length=255)
    grade_value: int = Field(..., ge=1, le=5)
    grade_type: GradeType
    date: date
    description: Optional[str] = None


class GradeUpdate(BaseModel):
    grade_value: Optional[int] = Field(None, ge=1, le=5)
    grade_type: Optional[GradeType] = None
    description: Optional[str] = None


class GradeResponse(BaseModel):
    id: uuid.UUID
    school_id: uuid.UUID
    class_group_id: uuid.UUID
    subject_id: uuid.UUID
    teacher_id: uuid.UUID
    student_name: str
    grade_value: int
    grade_type: GradeType
    date: date
    description: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class GradeBulkCreate(BaseModel):
    grades: List[GradeCreate]


class GradeStatsResponse(BaseModel):
    student_name: str
    average: float
    grade_count: int
    excellent_count: int  # 5
    good_count: int  # 4
    satisfactory_count: int  # 3
    poor_count: int  # 2
    very_poor_count: int  # 1


class ClassReportEntry(BaseModel):
    student_name: str
    subject_averages: dict  # subject_id -> average
    overall_average: float


class ClassReportResponse(BaseModel):
    class_group_id: uuid.UUID
    entries: List[ClassReportEntry]


# --- Homework Schemas ---

class HomeworkCreate(BaseModel):
    school_id: uuid.UUID
    class_group_id: uuid.UUID
    subject_id: uuid.UUID
    teacher_id: uuid.UUID
    title: str = Field(..., max_length=500)
    description: Optional[str] = None
    due_date: date
    assigned_date: date
    is_completed: bool = False


class HomeworkUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=500)
    description: Optional[str] = None
    due_date: Optional[date] = None
    is_completed: Optional[bool] = None


class HomeworkResponse(BaseModel):
    id: uuid.UUID
    school_id: uuid.UUID
    class_group_id: uuid.UUID
    subject_id: uuid.UUID
    teacher_id: uuid.UUID
    title: str
    description: Optional[str] = None
    due_date: date
    assigned_date: date
    is_completed: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
