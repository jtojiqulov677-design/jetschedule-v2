import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.academic import AcademicYear, Term
from app.schemas.academic import (
    AcademicYearCreate,
    AcademicYearResponse,
    AcademicYearUpdate,
    TermCreate,
    TermResponse,
    TermUpdate,
)

router = APIRouter()


@router.get("/", response_model=List[AcademicYearResponse])
async def list_academic_years(
    school_id: Optional[uuid.UUID] = None,
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
):
    stmt = select(AcademicYear)
    if school_id is not None:
        stmt = stmt.where(AcademicYear.school_id == school_id)
    stmt = stmt.offset(skip).limit(limit)
    result = await db.execute(stmt)
    return result.scalars().all()


@router.get("/{academic_year_id}", response_model=AcademicYearResponse)
async def get_academic_year(
    academic_year_id: uuid.UUID, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(AcademicYear).where(AcademicYear.id == academic_year_id)
    )
    ay = result.scalar_one_or_none()
    if not ay:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Academic year not found"
        )
    return ay


@router.post("/", response_model=AcademicYearResponse, status_code=status.HTTP_201_CREATED)
async def create_academic_year(
    data: AcademicYearCreate, db: AsyncSession = Depends(get_db)
):
    ay = AcademicYear(**data.model_dump())
    db.add(ay)
    await db.flush()
    await db.refresh(ay)
    return ay


@router.put("/{academic_year_id}", response_model=AcademicYearResponse)
async def update_academic_year(
    academic_year_id: uuid.UUID,
    data: AcademicYearUpdate,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(AcademicYear).where(AcademicYear.id == academic_year_id)
    )
    ay = result.scalar_one_or_none()
    if not ay:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Academic year not found"
        )
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(ay, key, value)
    await db.flush()
    await db.refresh(ay)
    return ay


@router.delete("/{academic_year_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_academic_year(
    academic_year_id: uuid.UUID, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(AcademicYear).where(AcademicYear.id == academic_year_id)
    )
    ay = result.scalar_one_or_none()
    if not ay:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Academic year not found"
        )
    await db.delete(ay)


# --- Terms ---

@router.get("/{academic_year_id}/terms", response_model=List[TermResponse])
async def list_terms(
    academic_year_id: uuid.UUID, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Term).where(Term.academic_year_id == academic_year_id)
    )
    return result.scalars().all()


@router.post(
    "/{academic_year_id}/terms",
    response_model=TermResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_term(
    academic_year_id: uuid.UUID,
    data: TermCreate,
    db: AsyncSession = Depends(get_db),
):
    # Verify the academic year exists
    result = await db.execute(
        select(AcademicYear).where(AcademicYear.id == academic_year_id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Academic year not found"
        )
    term = Term(academic_year_id=academic_year_id, **data.model_dump())
    db.add(term)
    await db.flush()
    await db.refresh(term)
    return term


@router.put("/terms/{term_id}", response_model=TermResponse)
async def update_term(
    term_id: uuid.UUID, data: TermUpdate, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Term).where(Term.id == term_id))
    term = result.scalar_one_or_none()
    if not term:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Term not found"
        )
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(term, key, value)
    await db.flush()
    await db.refresh(term)
    return term


@router.delete("/terms/{term_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_term(
    term_id: uuid.UUID, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Term).where(Term.id == term_id))
    term = result.scalar_one_or_none()
    if not term:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Term not found"
        )
    await db.delete(term)
