import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


# --- Subject ---
class SubjectCreate(BaseModel):
    school_id: uuid.UUID
    name: str = Field(..., max_length=255)
    short_name: str = Field(..., max_length=20)
    color: Optional[str] = None
    icon: Optional[str] = None


class SubjectUpdate(BaseModel):
    name: Optional[str] = None
    short_name: Optional[str] = None
    color: Optional[str] = None
    icon: Optional[str] = None
    is_active: Optional[bool] = None


class SubjectResponse(BaseModel):
    id: uuid.UUID
    school_id: uuid.UUID
    name: str
    short_name: str
    color: Optional[str] = None
    icon: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
