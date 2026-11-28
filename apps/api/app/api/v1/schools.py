import uuid
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.school import School
from app.schemas.school import SchoolCreate, SchoolResponse, SchoolUpdate

router = APIRouter()


@router.get("/", response_model=List[SchoolResponse])
async def list_schools(
    skip: int = 0, limit: int = 100, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(School).offset(skip).limit(limit))
    return result.scalars().all()


@router.get("/{school_id}", response_model=SchoolResponse)
async def get_school(school_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(School).where(School.id == school_id))
    school = result.scalar_one_or_none()
    if not school:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="School not found")
    return school


@router.post("/", response_model=SchoolResponse, status_code=status.HTTP_201_CREATED)
async def create_school(data: SchoolCreate, db: AsyncSession = Depends(get_db)):
    school = School(**data.model_dump())
    db.add(school)
    await db.flush()
    await db.refresh(school)
    return school


@router.put("/{school_id}", response_model=SchoolResponse)
async def update_school(
    school_id: uuid.UUID, data: SchoolUpdate, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(School).where(School.id == school_id))
    school = result.scalar_one_or_none()
    if not school:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="School not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(school, key, value)
    await db.flush()
    await db.refresh(school)
    return school


@router.delete("/{school_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_school(school_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(School).where(School.id == school_id))
    school = result.scalar_one_or_none()
    if not school:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="School not found")
    await db.delete(school)
