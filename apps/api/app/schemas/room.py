import uuid
from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field

from app.models.room import RoomType


# --- Room ---
class RoomCreate(BaseModel):
    school_id: uuid.UUID
    name: str = Field(..., max_length=100)
    short_name: Optional[str] = None
    capacity: int = 30
    floor: Optional[int] = None
    room_type: RoomType = RoomType.classroom
    equipment: Optional[List[str]] = []


class RoomUpdate(BaseModel):
    name: Optional[str] = None
    short_name: Optional[str] = None
    capacity: Optional[int] = None
    floor: Optional[int] = None
    room_type: Optional[RoomType] = None
    equipment: Optional[List[str]] = None
    is_active: Optional[bool] = None


class RoomResponse(BaseModel):
    id: uuid.UUID
    school_id: uuid.UUID
    name: str
    short_name: Optional[str] = None
    capacity: int
    floor: Optional[int] = None
    room_type: RoomType
    equipment: Optional[List[str]] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
