import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import get_current_user
from app.core.database import get_db
from app.models.booking import RoomBooking, BookingStatus
from app.models.user import User
from app.schemas.booking import RoomBookingCreate, RoomBookingResponse, RoomBookingUpdate

router = APIRouter()


@router.get("/", response_model=List[RoomBookingResponse])
async def list_bookings(
    school_id: uuid.UUID,
    room_id: Optional[uuid.UUID] = None,
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
):
    """List room bookings for a school, optionally filtered by room."""
    query = select(RoomBooking).where(RoomBooking.school_id == school_id)
    if room_id is not None:
        query = query.where(RoomBooking.room_id == room_id)
    query = query.offset(skip).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/{booking_id}", response_model=RoomBookingResponse)
async def get_booking(booking_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(RoomBooking).where(RoomBooking.id == booking_id))
    booking = result.scalar_one_or_none()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
    return booking


@router.post("/", response_model=RoomBookingResponse, status_code=status.HTTP_201_CREATED)
async def create_booking(
    data: RoomBookingCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    booking = RoomBooking(
        **data.model_dump(),
        booked_by_id=current_user.id,
        status=BookingStatus.pending,
    )
    db.add(booking)
    await db.flush()
    await db.refresh(booking)
    return booking


@router.put("/{booking_id}", response_model=RoomBookingResponse)
async def update_booking(
    booking_id: uuid.UUID,
    data: RoomBookingUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(RoomBooking).where(RoomBooking.id == booking_id))
    booking = result.scalar_one_or_none()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(booking, key, value)
    await db.flush()
    await db.refresh(booking)
    return booking


@router.delete("/{booking_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_booking(
    booking_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(RoomBooking).where(RoomBooking.id == booking_id))
    booking = result.scalar_one_or_none()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
    await db.delete(booking)
