import uuid
from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.attendance import AttendanceRecord, AttendanceStatus
from app.schemas.attendance import (
    AttendanceBulkCreate,
    AttendanceRecordCreate,
    AttendanceRecordResponse,
    AttendanceRecordUpdate,
    AttendanceStatsResponse,
)

router = APIRouter()


@router.get("/", response_model=List[AttendanceRecordResponse])
async def list_attendance(
    school_id: uuid.UUID,
    date: Optional[date] = None,
    class_group_id: Optional[uuid.UUID] = None,
    period: Optional[int] = Query(None, alias="period"),
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
):
    query = select(AttendanceRecord).where(AttendanceRecord.school_id == school_id)
    if date is not None:
        query = query.where(AttendanceRecord.date == date)
    if class_group_id is not None:
        query = query.where(AttendanceRecord.class_group_id == class_group_id)
    if period is not None:
        query = query.where(AttendanceRecord.period_order == period)
    query = query.order_by(AttendanceRecord.student_name).offset(skip).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@router.post("/", response_model=AttendanceRecordResponse, status_code=status.HTTP_201_CREATED)
async def create_attendance(data: AttendanceRecordCreate, db: AsyncSession = Depends(get_db)):
    record = AttendanceRecord(**data.model_dump())
    db.add(record)
    await db.flush()
    await db.refresh(record)
    return record


@router.post("/bulk", response_model=List[AttendanceRecordResponse], status_code=status.HTTP_201_CREATED)
async def bulk_create_attendance(data: AttendanceBulkCreate, db: AsyncSession = Depends(get_db)):
    records = []
    for r_data in data.records:
        record = AttendanceRecord(**r_data.model_dump())
        db.add(record)
        records.append(record)
    await db.flush()
    for r in records:
        await db.refresh(r)
    return records


@router.put("/{record_id}", response_model=AttendanceRecordResponse)
async def update_attendance(
    record_id: uuid.UUID, data: AttendanceRecordUpdate, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(AttendanceRecord).where(AttendanceRecord.id == record_id))
    record = result.scalar_one_or_none()
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attendance record not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(record, key, value)
    await db.flush()
    await db.refresh(record)
    return record


@router.get("/stats", response_model=AttendanceStatsResponse)
async def attendance_stats(
    school_id: uuid.UUID,
    class_group_id: Optional[uuid.UUID] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    db: AsyncSession = Depends(get_db),
):
    conditions = [AttendanceRecord.school_id == school_id]
    if class_group_id is not None:
        conditions.append(AttendanceRecord.class_group_id == class_group_id)
    if date_from is not None:
        conditions.append(AttendanceRecord.date >= date_from)
    if date_to is not None:
        conditions.append(AttendanceRecord.date <= date_to)

    where_clause = and_(*conditions)

    # Count total
    total_result = await db.execute(
        select(func.count(AttendanceRecord.id)).where(where_clause)
    )
    total = total_result.scalar() or 0

    if total == 0:
        return AttendanceStatsResponse(
            total_records=0,
            present_count=0,
            absent_count=0,
            late_count=0,
            excused_count=0,
            present_percentage=0.0,
            absent_percentage=0.0,
            late_percentage=0.0,
            excused_percentage=0.0,
        )

    # Count by status
    status_counts = {}
    for s in AttendanceStatus:
        count_result = await db.execute(
            select(func.count(AttendanceRecord.id)).where(
                and_(where_clause, AttendanceRecord.status == s)
            )
        )
        status_counts[s.value] = count_result.scalar() or 0

    return AttendanceStatsResponse(
        total_records=total,
        present_count=status_counts["present"],
        absent_count=status_counts["absent"],
        late_count=status_counts["late"],
        excused_count=status_counts["excused"],
        present_percentage=round(status_counts["present"] / total * 100, 1),
        absent_percentage=round(status_counts["absent"] / total * 100, 1),
        late_percentage=round(status_counts["late"] / total * 100, 1),
        excused_percentage=round(status_counts["excused"] / total * 100, 1),
    )
