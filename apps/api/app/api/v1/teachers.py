import uuid
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.teacher import Teacher
from app.schemas.teacher import TeacherBulkCreate, TeacherCreate, TeacherResponse, TeacherUpdate

router = APIRouter()


@router.get("/", response_model=List[TeacherResponse])
async def list_teachers(
    school_id: uuid.UUID,
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Teacher).where(Teacher.school_id == school_id).offset(skip).limit(limit)
    )
    return result.scalars().all()


@router.get("/{teacher_id}", response_model=TeacherResponse)
async def get_teacher(teacher_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Teacher).where(Teacher.id == teacher_id))
    teacher = result.scalar_one_or_none()
    if not teacher:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Teacher not found")
    return teacher


@router.post("/", response_model=TeacherResponse, status_code=status.HTTP_201_CREATED)
async def create_teacher(data: TeacherCreate, db: AsyncSession = Depends(get_db)):
    teacher = Teacher(**data.model_dump())
    db.add(teacher)
    await db.flush()
    await db.refresh(teacher)
    return teacher


@router.post("/bulk", response_model=List[TeacherResponse], status_code=status.HTTP_201_CREATED)
async def bulk_create_teachers(data: TeacherBulkCreate, db: AsyncSession = Depends(get_db)):
    teachers = []
    for t_data in data.teachers:
        teacher_create = TeacherCreate(**t_data) if isinstance(t_data, dict) else t_data
        teacher = Teacher(**teacher_create.model_dump())
        db.add(teacher)
        teachers.append(teacher)
    await db.flush()
    for t in teachers:
        await db.refresh(t)
    return teachers


@router.put("/{teacher_id}", response_model=TeacherResponse)
async def update_teacher(
    teacher_id: uuid.UUID, data: TeacherUpdate, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Teacher).where(Teacher.id == teacher_id))
    teacher = result.scalar_one_or_none()
    if not teacher:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Teacher not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(teacher, key, value)
    await db.flush()
    await db.refresh(teacher)
    return teacher


@router.delete("/{teacher_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_teacher(teacher_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Teacher).where(Teacher.id == teacher_id))
    teacher = result.scalar_one_or_none()
    if not teacher:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Teacher not found")
    await db.delete(teacher)
