import uuid
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.constraint import Constraint
from app.schemas.constraint import ConstraintCreate, ConstraintResponse, ConstraintUpdate

router = APIRouter()


@router.get("/", response_model=List[ConstraintResponse])
async def list_constraints(
    school_id: uuid.UUID,
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Constraint).where(Constraint.school_id == school_id).offset(skip).limit(limit)
    )
    return result.scalars().all()


@router.get("/{constraint_id}", response_model=ConstraintResponse)
async def get_constraint(constraint_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Constraint).where(Constraint.id == constraint_id))
    constraint = result.scalar_one_or_none()
    if not constraint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Constraint not found")
    return constraint


@router.post("/", response_model=ConstraintResponse, status_code=status.HTTP_201_CREATED)
async def create_constraint(data: ConstraintCreate, db: AsyncSession = Depends(get_db)):
    constraint = Constraint(**data.model_dump())
    db.add(constraint)
    await db.flush()
    await db.refresh(constraint)
    return constraint


@router.put("/{constraint_id}", response_model=ConstraintResponse)
async def update_constraint(
    constraint_id: uuid.UUID, data: ConstraintUpdate, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Constraint).where(Constraint.id == constraint_id))
    constraint = result.scalar_one_or_none()
    if not constraint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Constraint not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(constraint, key, value)
    await db.flush()
    await db.refresh(constraint)
    return constraint


@router.delete("/{constraint_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_constraint(constraint_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Constraint).where(Constraint.id == constraint_id))
    constraint = result.scalar_one_or_none()
    if not constraint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Constraint not found")
    await db.delete(constraint)
