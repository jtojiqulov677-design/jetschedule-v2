import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.bell_schedule import BellSchedule, Period
from app.schemas.bell_schedule import (
    BellScheduleCreate,
    BellScheduleResponse,
    BellScheduleUpdate,
    PeriodCreate,
    PeriodResponse,
    PeriodUpdate,
)

router = APIRouter()


@router.get("/", response_model=List[BellScheduleResponse])
async def list_bell_schedules(
    school_id: Optional[uuid.UUID] = None,
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
):
    stmt = select(BellSchedule)
    if school_id is not None:
        stmt = stmt.where(BellSchedule.school_id == school_id)
    stmt = stmt.offset(skip).limit(limit)
    result = await db.execute(stmt)
    return result.scalars().unique().all()


@router.get("/{schedule_id}", response_model=BellScheduleResponse)
async def get_bell_schedule(
    schedule_id: uuid.UUID, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(BellSchedule).where(BellSchedule.id == schedule_id)
    )
    bs = result.scalar_one_or_none()
    if not bs:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Bell schedule not found"
        )
    return bs


@router.post("/", response_model=BellScheduleResponse, status_code=status.HTTP_201_CREATED)
async def create_bell_schedule(
    data: BellScheduleCreate, db: AsyncSession = Depends(get_db)
):
    bs = BellSchedule(**data.model_dump())
    db.add(bs)
    await db.flush()
    await db.refresh(bs)
    return bs


@router.put("/{schedule_id}", response_model=BellScheduleResponse)
async def update_bell_schedule(
    schedule_id: uuid.UUID,
    data: BellScheduleUpdate,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(BellSchedule).where(BellSchedule.id == schedule_id)
    )
    bs = result.scalar_one_or_none()
    if not bs:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Bell schedule not found"
        )
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(bs, key, value)
    await db.flush()
    await db.refresh(bs)
    return bs


@router.delete("/{schedule_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_bell_schedule(
    schedule_id: uuid.UUID, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(BellSchedule).where(BellSchedule.id == schedule_id)
    )
    bs = result.scalar_one_or_none()
    if not bs:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Bell schedule not found"
        )
    await db.delete(bs)


# --- Periods ---

@router.post(
    "/{schedule_id}/periods",
    response_model=PeriodResponse,
    status_code=status.HTTP_201_CREATED,
)
async def add_period(
    schedule_id: uuid.UUID,
    data: PeriodCreate,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(BellSchedule).where(BellSchedule.id == schedule_id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Bell schedule not found"
        )
    period = Period(bell_schedule_id=schedule_id, **data.model_dump())
    db.add(period)
    await db.flush()
    await db.refresh(period)
    return period


@router.put("/periods/{period_id}", response_model=PeriodResponse)
async def update_period(
    period_id: uuid.UUID,
    data: PeriodUpdate,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Period).where(Period.id == period_id))
    period = result.scalar_one_or_none()
    if not period:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Period not found"
        )
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(period, key, value)
    await db.flush()
    await db.refresh(period)
    return period


@router.delete("/periods/{period_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_period(
    period_id: uuid.UUID, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Period).where(Period.id == period_id))
    period = result.scalar_one_or_none()
    if not period:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Period not found"
        )
    await db.delete(period)


@router.post(
    "/{schedule_id}/periods/bulk",
    response_model=List[PeriodResponse],
    status_code=status.HTTP_201_CREATED,
)
async def bulk_replace_periods(
    schedule_id: uuid.UUID,
    periods: List[PeriodCreate],
    db: AsyncSession = Depends(get_db),
):
    # Verify bell schedule exists
    result = await db.execute(
        select(BellSchedule).where(BellSchedule.id == schedule_id)
    )
    bs = result.scalar_one_or_none()
    if not bs:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Bell schedule not found"
        )
    # Delete existing periods
    existing = await db.execute(
        select(Period).where(Period.bell_schedule_id == schedule_id)
    )
    for p in existing.scalars().all():
        await db.delete(p)
    await db.flush()
    # Create new periods
    new_periods = []
    for pd in periods:
        period = Period(bell_schedule_id=schedule_id, **pd.model_dump())
        db.add(period)
        new_periods.append(period)
    await db.flush()
    for p in new_periods:
        await db.refresh(p)
    return new_periods
