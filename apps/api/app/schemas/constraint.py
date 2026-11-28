import uuid
from datetime import datetime
from typing import Any, Dict, Optional

from pydantic import BaseModel, Field

from app.models.constraint import ConstraintType, TargetType


class ConstraintCreate(BaseModel):
    school_id: uuid.UUID
    constraint_type: ConstraintType
    target_type: TargetType
    target_id: Optional[uuid.UUID] = None
    parameters: Optional[Dict[str, Any]] = {}
    weight: float = Field(100.0, ge=0.0, le=100.0)
    description: Optional[str] = None


class ConstraintUpdate(BaseModel):
    constraint_type: Optional[ConstraintType] = None
    target_type: Optional[TargetType] = None
    target_id: Optional[uuid.UUID] = None
    parameters: Optional[Dict[str, Any]] = None
    weight: Optional[float] = None
    is_active: Optional[bool] = None
    description: Optional[str] = None


class ConstraintResponse(BaseModel):
    id: uuid.UUID
    school_id: uuid.UUID
    constraint_type: ConstraintType
    target_type: TargetType
    target_id: Optional[uuid.UUID] = None
    parameters: Optional[Dict[str, Any]] = None
    weight: float
    is_active: bool
    description: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
