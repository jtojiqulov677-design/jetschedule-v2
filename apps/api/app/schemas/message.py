import uuid
from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field

from app.models.message import MessageType


class MessageCreate(BaseModel):
    school_id: uuid.UUID
    sender_id: Optional[uuid.UUID] = None
    message_type: MessageType
    title: str = Field(..., max_length=500)
    content: str
    target_role: Optional[str] = None
    target_class_id: Optional[uuid.UUID] = None
    is_pinned: bool = False


class MessageUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=500)
    content: Optional[str] = None
    target_role: Optional[str] = None
    target_class_id: Optional[uuid.UUID] = None
    is_read: Optional[bool] = None
    is_pinned: Optional[bool] = None


class MessageResponse(BaseModel):
    id: uuid.UUID
    school_id: uuid.UUID
    sender_id: Optional[uuid.UUID] = None
    message_type: MessageType
    title: str
    content: str
    target_role: Optional[str] = None
    target_class_id: Optional[uuid.UUID] = None
    is_read: bool
    is_pinned: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class MarkReadRequest(BaseModel):
    message_ids: List[uuid.UUID]


class UnreadCountResponse(BaseModel):
    unread_count: int
