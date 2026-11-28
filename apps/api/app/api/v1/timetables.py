import uuid
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.timetable import Timetable, TimetableStatus
from app.schemas.timetable import TimetableCreate, TimetableGenerate, TimetableResponse, TimetableUpdate
from app.solver.engine import SolverEngine

router = APIRouter()


@router.get("/", response_model=List[TimetableResponse])
async def list_timetables(
    school_id: uuid.UUID,
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Timetable).where(Timetable.school_id == school_id).offset(skip).limit(limit)
    )
    return result.scalars().all()


@router.get("/{timetable_id}", response_model=TimetableResponse)
async def get_timetable(timetable_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Timetable).where(Timetable.id == timetable_id))
    timetable = result.scalar_one_or_none()
    if not timetable:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Timetable not found")
    return timetable


@router.post("/", response_model=TimetableResponse, status_code=status.HTTP_201_CREATED)
async def create_timetable(data: TimetableCreate, db: AsyncSession = Depends(get_db)):
    timetable = Timetable(**data.model_dump(), status=TimetableStatus.draft)
    db.add(timetable)
    await db.flush()
    await db.refresh(timetable)
    return timetable


@router.put("/{timetable_id}", response_model=TimetableResponse)
async def update_timetable(
    timetable_id: uuid.UUID, data: TimetableUpdate, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Timetable).where(Timetable.id == timetable_id))
    timetable = result.scalar_one_or_none()
    if not timetable:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Timetable not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(timetable, key, value)
    await db.flush()
    await db.refresh(timetable)
    return timetable


@router.delete("/{timetable_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_timetable(timetable_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Timetable).where(Timetable.id == timetable_id))
    timetable = result.scalar_one_or_none()
    if not timetable:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Timetable not found")
    await db.delete(timetable)


@router.post("/{timetable_id}/generate", response_model=TimetableResponse)
async def generate_timetable(
    timetable_id: uuid.UUID,
    data: TimetableGenerate,
    db: AsyncSession = Depends(get_db),
):
    """Trigger timetable generation using the solver engine."""
    result = await db.execute(select(Timetable).where(Timetable.id == timetable_id))
    timetable = result.scalar_one_or_none()
    if not timetable:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Timetable not found")

    timetable.status = TimetableStatus.generating
    timetable.solver_strategy = data.solver_strategy
    await db.flush()

    # TODO: In production, this should be dispatched to a Celery task
    solver = SolverEngine(db=db, timetable=timetable)
    await solver.solve()

    await db.refresh(timetable)
    return timetable
