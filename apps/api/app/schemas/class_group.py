import uuid
from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field

from app.models.class_group import GroupType


# --- ClassGroup ---
class ClassGroupCreate(BaseModel):
    school_id: uuid.UUID
    name: str = Field(..., max_length=20)
    grade_level: int = Field(..., ge=1, le=11)
    capacity: int = 30
    class_teacher_id: Optional[uuid.UUID] = None


class ClassGroupUpdate(BaseModel):
    name: Optional[str] = None
    grade_level: Optional[int] = None
    capacity: Optional[int] = None
    class_teacher_id: Optional[uuid.UUID] = None
    is_active: Optional[bool] = None


class ClassGroupResponse(BaseModel):
    id: uuid.UUID
    school_id: uuid.UUID
    name: str
    grade_level: int
    capacity: int
    class_teacher_id: Optional[uuid.UUID] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# --- StudentGroup ---
class StudentGroupCreate(BaseModel):
    class_group_id: uuid.UUID
    name: str = Field(..., max_length=50)
    group_type: GroupType = GroupType.full


class StudentGroupUpdate(BaseModel):
    name: Optional[str] = None
    group_type: Optional[GroupType] = None


class StudentGroupResponse(BaseModel):
    id: uuid.UUID
    class_group_id: uuid.UUID
    name: str
    group_type: GroupType
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
