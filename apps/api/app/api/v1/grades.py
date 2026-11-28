import uuid
from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.grade import Grade, GradeType, Homework
from app.schemas.grade import (
    ClassReportEntry,
    ClassReportResponse,
    GradeBulkCreate,
    GradeCreate,
    GradeResponse,
    GradeStatsResponse,
    GradeUpdate,
    HomeworkCreate,
    HomeworkResponse,
    HomeworkUpdate,
)

router = APIRouter()


# ── Grade endpoints ──────────────────────────────────────────────

@router.get("/", response_model=List[GradeResponse])
async def list_grades(
    school_id: uuid.UUID,
    class_group_id: Optional[uuid.UUID] = None,
    subject_id: Optional[uuid.UUID] = None,
    student_name: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    grade_type: Optional[GradeType] = None,
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
):
    query = select(Grade).where(Grade.school_id == school_id)
    if class_group_id is not None:
        query = query.where(Grade.class_group_id == class_group_id)
    if subject_id is not None:
        query = query.where(Grade.subject_id == subject_id)
    if student_name is not None:
        query = query.where(Grade.student_name.ilike(f"%{student_name}%"))
    if date_from is not None:
        query = query.where(Grade.date >= date_from)
    if date_to is not None:
        query = query.where(Grade.date <= date_to)
    if grade_type is not None:
        query = query.where(Grade.grade_type == grade_type)
    query = query.order_by(Grade.date.desc(), Grade.student_name).offset(skip).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@router.post("/", response_model=GradeResponse, status_code=status.HTTP_201_CREATED)
async def create_grade(data: GradeCreate, db: AsyncSession = Depends(get_db)):
    grade = Grade(**data.model_dump())
    db.add(grade)
    await db.flush()
    await db.refresh(grade)
    return grade


@router.post("/bulk", response_model=List[GradeResponse], status_code=status.HTTP_201_CREATED)
async def bulk_create_grades(data: GradeBulkCreate, db: AsyncSession = Depends(get_db)):
    grades = []
    for g_data in data.grades:
        grade = Grade(**g_data.model_dump())
        db.add(grade)
        grades.append(grade)
    await db.flush()
    for g in grades:
        await db.refresh(g)
    return grades


@router.get("/{grade_id}", response_model=GradeResponse)
async def get_grade(grade_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Grade).where(Grade.id == grade_id))
    grade = result.scalar_one_or_none()
    if not grade:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Grade not found")
    return grade


@router.put("/{grade_id}", response_model=GradeResponse)
async def update_grade(
    grade_id: uuid.UUID, data: GradeUpdate, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Grade).where(Grade.id == grade_id))
    grade = result.scalar_one_or_none()
    if not grade:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Grade not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(grade, key, value)
    await db.flush()
    await db.refresh(grade)
    return grade


@router.delete("/{grade_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_grade(grade_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Grade).where(Grade.id == grade_id))
    grade = result.scalar_one_or_none()
    if not grade:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Grade not found")
    await db.delete(grade)
    await db.flush()


@router.get("/stats", response_model=List[GradeStatsResponse])
async def grade_stats(
    school_id: uuid.UUID,
    class_group_id: Optional[uuid.UUID] = None,
    subject_id: Optional[uuid.UUID] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    db: AsyncSession = Depends(get_db),
):
    conditions = [Grade.school_id == school_id]
    if class_group_id is not None:
        conditions.append(Grade.class_group_id == class_group_id)
    if subject_id is not None:
        conditions.append(Grade.subject_id == subject_id)
    if date_from is not None:
        conditions.append(Grade.date >= date_from)
    if date_to is not None:
        conditions.append(Grade.date <= date_to)

    where_clause = and_(*conditions)

    query = (
        select(
            Grade.student_name,
            func.avg(Grade.grade_value).label("average"),
            func.count(Grade.id).label("grade_count"),
            func.sum(func.cast(Grade.grade_value == 5, Integer)).label("excellent_count"),
            func.sum(func.cast(Grade.grade_value == 4, Integer)).label("good_count"),
            func.sum(func.cast(Grade.grade_value == 3, Integer)).label("satisfactory_count"),
            func.sum(func.cast(Grade.grade_value == 2, Integer)).label("poor_count"),
            func.sum(func.cast(Grade.grade_value == 1, Integer)).label("very_poor_count"),
        )
        .where(where_clause)
        .group_by(Grade.student_name)
        .order_by(Grade.student_name)
    )

    result = await db.execute(query)
    rows = result.all()

    return [
        GradeStatsResponse(
            student_name=row.student_name,
            average=round(float(row.average), 2),
            grade_count=row.grade_count,
            excellent_count=row.excellent_count or 0,
            good_count=row.good_count or 0,
            satisfactory_count=row.satisfactory_count or 0,
            poor_count=row.poor_count or 0,
            very_poor_count=row.very_poor_count or 0,
        )
        for row in rows
    ]


@router.get("/report", response_model=ClassReportResponse)
async def class_report(
    school_id: uuid.UUID,
    class_group_id: uuid.UUID,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    db: AsyncSession = Depends(get_db),
):
    conditions = [
        Grade.school_id == school_id,
        Grade.class_group_id == class_group_id,
    ]
    if date_from is not None:
        conditions.append(Grade.date >= date_from)
    if date_to is not None:
        conditions.append(Grade.date <= date_to)

    where_clause = and_(*conditions)

    query = (
        select(
            Grade.student_name,
            Grade.subject_id,
            func.avg(Grade.grade_value).label("average"),
        )
        .where(where_clause)
        .group_by(Grade.student_name, Grade.subject_id)
        .order_by(Grade.student_name)
    )

    result = await db.execute(query)
    rows = result.all()

    # Group by student
    student_data: dict = {}
    for row in rows:
        name = row.student_name
        if name not in student_data:
            student_data[name] = {}
        student_data[name][str(row.subject_id)] = round(float(row.average), 2)

    entries = []
    for name, subject_averages in student_data.items():
        overall = round(sum(subject_averages.values()) / len(subject_averages), 2) if subject_averages else 0.0
        entries.append(ClassReportEntry(
            student_name=name,
            subject_averages=subject_averages,
            overall_average=overall,
        ))

    return ClassReportResponse(class_group_id=class_group_id, entries=entries)


# ── Homework endpoints ───────────────────────────────────────────

@router.get("/homework/", response_model=List[HomeworkResponse])
async def list_homework(
    school_id: uuid.UUID,
    class_group_id: Optional[uuid.UUID] = None,
    subject_id: Optional[uuid.UUID] = None,
    is_completed: Optional[bool] = None,
    due_from: Optional[date] = None,
    due_to: Optional[date] = None,
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
):
    query = select(Homework).where(Homework.school_id == school_id)
    if class_group_id is not None:
        query = query.where(Homework.class_group_id == class_group_id)
    if subject_id is not None:
        query = query.where(Homework.subject_id == subject_id)
    if is_completed is not None:
        query = query.where(Homework.is_completed == is_completed)
    if due_from is not None:
        query = query.where(Homework.due_date >= due_from)
    if due_to is not None:
        query = query.where(Homework.due_date <= due_to)
    query = query.order_by(Homework.due_date.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@router.post("/homework/", response_model=HomeworkResponse, status_code=status.HTTP_201_CREATED)
async def create_homework(data: HomeworkCreate, db: AsyncSession = Depends(get_db)):
    hw = Homework(**data.model_dump())
    db.add(hw)
    await db.flush()
    await db.refresh(hw)
    return hw


@router.get("/homework/{homework_id}", response_model=HomeworkResponse)
async def get_homework(homework_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Homework).where(Homework.id == homework_id))
    hw = result.scalar_one_or_none()
    if not hw:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Homework not found")
    return hw


@router.put("/homework/{homework_id}", response_model=HomeworkResponse)
async def update_homework(
    homework_id: uuid.UUID, data: HomeworkUpdate, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Homework).where(Homework.id == homework_id))
    hw = result.scalar_one_or_none()
    if not hw:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Homework not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(hw, key, value)
    await db.flush()
    await db.refresh(hw)
    return hw


@router.delete("/homework/{homework_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_homework(homework_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Homework).where(Homework.id == homework_id))
    hw = result.scalar_one_or_none()
    if not hw:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Homework not found")
    await db.delete(hw)
    await db.flush()
