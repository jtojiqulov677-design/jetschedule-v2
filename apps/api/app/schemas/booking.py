import uuid
from datetime import date, datetime, time
from typing import List, Optional

from pydantic import BaseModel, Field

from app.models.booking import BookingStatus


# --- RoomBooking ---

class RoomBookingCreate(BaseModel):
    school_id: uuid.UUID
    room_id: uuid.UUID
    title: str = Field(..., max_length=255)
    description: Optional[str] = None
    date: date
    start_time: time
    end_time: time


class RoomBookingUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    date: Optional[date] = None
    start_time: Optional[time] = None
    end_time: Optional[time] = None
    status: Optional[BookingStatus] = None


class RoomBookingResponse(BaseModel):
    id: uuid.UUID
    school_id: uuid.UUID
    room_id: uuid.UUID
    booked_by_id: uuid.UUID
    title: str
    description: Optional[str] = None
    date: date
    start_time: time
    end_time: time
    status: BookingStatus
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# --- SchoolEvent ---

class SchoolEventCreate(BaseModel):
    school_id: uuid.UUID
    title: str = Field(..., max_length=255)
    description: Optional[str] = None
    event_type: str = Field(..., max_length=50)
    start_date: date
    end_date: date
    start_time: Optional[time] = None
    end_time: Optional[time] = None
    affects_timetable: bool = False
    affected_classes: Optional[List[str]] = []


class SchoolEventUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    event_type: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    start_time: Optional[time] = None
    end_time: Optional[time] = None
    affects_timetable: Optional[bool] = None
    affected_classes: Optional[List[str]] = None


class SchoolEventResponse(BaseModel):
    id: uuid.UUID
    school_id: uuid.UUID
    title: str
    description: Optional[str] = None
    event_type: str
    start_date: date
    end_date: date
    start_time: Optional[time] = None
    end_time: Optional[time] = None
    affects_timetable: bool
    affected_classes: Optional[List[str]] = None
    created_by_id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
