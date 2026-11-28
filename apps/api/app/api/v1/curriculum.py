import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.curriculum import CurriculumEntry
from app.schemas.curriculum import (
    CurriculumEntryCreate,
    CurriculumEntryResponse,
    CurriculumEntryUpdate,
)

router = APIRouter()


@router.get("/", response_model=List[CurriculumEntryResponse])
async def list_curriculum_entries(
    school_id: Optional[uuid.UUID] = None,
    academic_year_id: Optional[uuid.UUID] = None,
    class_group_id: Optional[uuid.UUID] = None,
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
):
    stmt = select(CurriculumEntry)
    if school_id is not None:
        stmt = stmt.where(CurriculumEntry.school_id == school_id)
    if academic_year_id is not None:
        stmt = stmt.where(CurriculumEntry.academic_year_id == academic_year_id)
    if class_group_id is not None:
        stmt = stmt.where(CurriculumEntry.class_group_id == class_group_id)
    stmt = stmt.offset(skip).limit(limit)
    result = await db.execute(stmt)
    return result.scalars().all()


@router.post("/", response_model=CurriculumEntryResponse, status_code=status.HTTP_201_CREATED)
async def create_curriculum_entry(
    data: CurriculumEntryCreate, db: AsyncSession = Depends(get_db)
):
    entry = CurriculumEntry(**data.model_dump())
    db.add(entry)
    await db.flush()
    await db.refresh(entry)
    return entry


@router.put("/{entry_id}", response_model=CurriculumEntryResponse)
async def update_curriculum_entry(
    entry_id: uuid.UUID,
    data: CurriculumEntryUpdate,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(CurriculumEntry).where(CurriculumEntry.id == entry_id)
    )
    entry = result.scalar_one_or_none()
    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Curriculum entry not found"
        )
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(entry, key, value)
    await db.flush()
    await db.refresh(entry)
    return entry


@router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_curriculum_entry(
    entry_id: uuid.UUID, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(CurriculumEntry).where(CurriculumEntry.id == entry_id)
    )
    entry = result.scalar_one_or_none()
    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Curriculum entry not found"
        )
    await db.delete(entry)


@router.post("/bulk", response_model=List[CurriculumEntryResponse], status_code=status.HTTP_201_CREATED)
async def bulk_create_curriculum_entries(
    entries: List[CurriculumEntryCreate],
    db: AsyncSession = Depends(get_db),
):
    created = []
    for data in entries:
        entry = CurriculumEntry(**data.model_dump())
        db.add(entry)
        created.append(entry)
    await db.flush()
    for entry in created:
        await db.refresh(entry)
    return created
