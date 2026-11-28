import uuid
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.class_group import ClassGroup, StudentGroup
from app.schemas.class_group import (
    ClassGroupCreate,
    ClassGroupResponse,
    ClassGroupUpdate,
    StudentGroupCreate,
    StudentGroupResponse,
    StudentGroupUpdate,
)

router = APIRouter()


# --- ClassGroup CRUD ---
@router.get("/", response_model=List[ClassGroupResponse])
async def list_class_groups(
    school_id: uuid.UUID,
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ClassGroup).where(ClassGroup.school_id == school_id).offset(skip).limit(limit)
    )
    return result.scalars().all()


@router.get("/{class_group_id}", response_model=ClassGroupResponse)
async def get_class_group(class_group_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(ClassGroup).where(ClassGroup.id == class_group_id))
    cg = result.scalar_one_or_none()
    if not cg:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="ClassGroup not found")
    return cg


@router.post("/", response_model=ClassGroupResponse, status_code=status.HTTP_201_CREATED)
async def create_class_group(data: ClassGroupCreate, db: AsyncSession = Depends(get_db)):
    cg = ClassGroup(**data.model_dump())
    db.add(cg)
    await db.flush()
    await db.refresh(cg)
    return cg


@router.put("/{class_group_id}", response_model=ClassGroupResponse)
async def update_class_group(
    class_group_id: uuid.UUID, data: ClassGroupUpdate, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(ClassGroup).where(ClassGroup.id == class_group_id))
    cg = result.scalar_one_or_none()
    if not cg:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="ClassGroup not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(cg, key, value)
    await db.flush()
    await db.refresh(cg)
    return cg


@router.delete("/{class_group_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_class_group(class_group_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(ClassGroup).where(ClassGroup.id == class_group_id))
    cg = result.scalar_one_or_none()
    if not cg:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="ClassGroup not found")
    await db.delete(cg)


# --- StudentGroup CRUD ---
@router.get("/{class_group_id}/groups", response_model=List[StudentGroupResponse])
async def list_student_groups(class_group_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(StudentGroup).where(StudentGroup.class_group_id == class_group_id)
    )
    return result.scalars().all()


@router.post("/{class_group_id}/groups", response_model=StudentGroupResponse, status_code=status.HTTP_201_CREATED)
async def create_student_group(
    class_group_id: uuid.UUID, data: StudentGroupCreate, db: AsyncSession = Depends(get_db)
):
    sg = StudentGroup(class_group_id=class_group_id, name=data.name, group_type=data.group_type)
    db.add(sg)
    await db.flush()
    await db.refresh(sg)
    return sg


@router.put("/groups/{group_id}", response_model=StudentGroupResponse)
async def update_student_group(
    group_id: uuid.UUID, data: StudentGroupUpdate, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(StudentGroup).where(StudentGroup.id == group_id))
    sg = result.scalar_one_or_none()
    if not sg:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="StudentGroup not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(sg, key, value)
    await db.flush()
    await db.refresh(sg)
    return sg


@router.delete("/groups/{group_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_student_group(group_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(StudentGroup).where(StudentGroup.id == group_id))
    sg = result.scalar_one_or_none()
    if not sg:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="StudentGroup not found")
    await db.delete(sg)
