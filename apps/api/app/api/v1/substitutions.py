import uuid
from datetime import date, timedelta
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.models.bell_schedule import Period
from app.models.curriculum import CurriculumEntry
from app.models.substitution import AbsenceReason, Substitution, SubstitutionStatus, TeacherAbsence
from app.models.teacher import Teacher
from app.models.timetable import Timetable, TimetableSlot
from app.schemas.substitution import (
    AutoSubstituteRequest,
    AutoSubstituteResponse,
    SlotSuggestions,
    SubstituteSuggestion,
    SubstitutionCreate,
    SubstitutionResponse,
    SubstitutionUpdate,
    SuggestRequest,
    SuggestResponse,
    TeacherAbsenceCreate,
    TeacherAbsenceResponse,
    TeacherAbsenceUpdate,
)

router = APIRouter()


# ==================== Absences ====================


@router.post("/absences/", response_model=TeacherAbsenceResponse, status_code=status.HTTP_201_CREATED)
async def create_absence(data: TeacherAbsenceCreate, db: AsyncSession = Depends(get_db)):
    """Record a teacher absence."""
    absence = TeacherAbsence(**data.model_dump())
    db.add(absence)
    await db.flush()
    await db.refresh(absence)
    return absence


@router.get("/absences/", response_model=List[TeacherAbsenceResponse])
async def list_absences(
    school_id: uuid.UUID,
    date_filter: Optional[date] = Query(None, alias="date"),
    teacher_id: Optional[uuid.UUID] = None,
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
):
    """List absences with optional filters."""
    query = select(TeacherAbsence).where(TeacherAbsence.school_id == school_id)
    if date_filter is not None:
        query = query.where(TeacherAbsence.date == date_filter)
    if teacher_id is not None:
        query = query.where(TeacherAbsence.teacher_id == teacher_id)
    query = query.offset(skip).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@router.delete("/absences/{absence_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_absence(absence_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    """Cancel/delete an absence and its related substitutions."""
    result = await db.execute(select(TeacherAbsence).where(TeacherAbsence.id == absence_id))
    absence = result.scalar_one_or_none()
    if not absence:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Absence not found")
    await db.delete(absence)


# ==================== Substitutions ====================


@router.get("/", response_model=List[SubstitutionResponse])
async def list_substitutions(
    school_id: uuid.UUID,
    date_filter: Optional[date] = Query(None, alias="date"),
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
):
    """List substitutions for a school, optionally filtered by date."""
    query = select(Substitution).where(Substitution.school_id == school_id)
    if date_filter is not None:
        query = query.where(Substitution.date == date_filter)
    query = query.offset(skip).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@router.post("/", response_model=SubstitutionResponse, status_code=status.HTTP_201_CREATED)
async def create_substitution(data: SubstitutionCreate, db: AsyncSession = Depends(get_db)):
    """Create a substitution record."""
    substitution = Substitution(**data.model_dump())
    db.add(substitution)
    await db.flush()
    await db.refresh(substitution)
    return substitution


@router.put("/{substitution_id}", response_model=SubstitutionResponse)
async def update_substitution(
    substitution_id: uuid.UUID,
    data: SubstitutionUpdate,
    db: AsyncSession = Depends(get_db),
):
    """Update a substitution (approve/reject/change substitute)."""
    result = await db.execute(select(Substitution).where(Substitution.id == substitution_id))
    substitution = result.scalar_one_or_none()
    if not substitution:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Substitution not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(substitution, key, value)
    await db.flush()
    await db.refresh(substitution)
    return substitution


@router.delete("/{substitution_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_substitution(substitution_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    """Delete a substitution."""
    result = await db.execute(select(Substitution).where(Substitution.id == substitution_id))
    substitution = result.scalar_one_or_none()
    if not substitution:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Substitution not found")
    await db.delete(substitution)


# ==================== Suggestion Engine ====================


async def _get_affected_slots(
    absence: TeacherAbsence,
    db: AsyncSession,
) -> List[TimetableSlot]:
    """Find all timetable slots affected by an absence."""
    # Get the active timetable for the school
    timetable_result = await db.execute(
        select(Timetable).where(
            and_(
                Timetable.school_id == absence.school_id,
                Timetable.is_active == True,
            )
        )
    )
    timetable = timetable_result.scalar_one_or_none()
    if not timetable:
        return []

    # Determine day_of_week from the absence date (isoweekday: 1=Mon, 7=Sun)
    day_of_week = absence.date.isoweekday()

    # Find slots for this teacher on that day
    slot_query = select(TimetableSlot).where(
        and_(
            TimetableSlot.timetable_id == timetable.id,
            TimetableSlot.teacher_id == absence.teacher_id,
            TimetableSlot.day_of_week == day_of_week,
        )
    )

    # If not full day, filter by period order range
    if not absence.is_full_day and (absence.start_period is not None or absence.end_period is not None):
        # Get period IDs within the range
        period_query = select(Period.id).where(Period.bell_schedule_id == timetable.bell_schedule_id)
        if absence.start_period is not None:
            period_query = period_query.where(Period.order_num >= absence.start_period)
        if absence.end_period is not None:
            period_query = period_query.where(Period.order_num <= absence.end_period)
        period_result = await db.execute(period_query)
        period_ids = [row[0] for row in period_result.fetchall()]
        if not period_ids:
            return []
        slot_query = slot_query.where(TimetableSlot.period_id.in_(period_ids))

    slot_result = await db.execute(slot_query)
    return list(slot_result.scalars().all())


async def _get_teachers_busy_at_slot(
    school_id: uuid.UUID,
    timetable_id: uuid.UUID,
    day_of_week: int,
    period_id: uuid.UUID,
    db: AsyncSession,
) -> List[uuid.UUID]:
    """Get teacher IDs already teaching at a specific slot."""
    result = await db.execute(
        select(TimetableSlot.teacher_id).where(
            and_(
                TimetableSlot.timetable_id == timetable_id,
                TimetableSlot.day_of_week == day_of_week,
                TimetableSlot.period_id == period_id,
            )
        )
    )
    return [row[0] for row in result.fetchall()]


async def _get_absent_teacher_ids(
    school_id: uuid.UUID,
    target_date: date,
    db: AsyncSession,
) -> List[uuid.UUID]:
    """Get all teacher IDs who are absent on a given date."""
    result = await db.execute(
        select(TeacherAbsence.teacher_id).where(
            and_(
                TeacherAbsence.school_id == school_id,
                TeacherAbsence.date == target_date,
            )
        )
    )
    return [row[0] for row in result.fetchall()]


async def _count_teacher_hours_on_date(
    teacher_id: uuid.UUID,
    timetable_id: uuid.UUID,
    day_of_week: int,
    db: AsyncSession,
) -> int:
    """Count how many slots a teacher has on a given day."""
    result = await db.execute(
        select(func.count()).select_from(TimetableSlot).where(
            and_(
                TimetableSlot.timetable_id == timetable_id,
                TimetableSlot.teacher_id == teacher_id,
                TimetableSlot.day_of_week == day_of_week,
            )
        )
    )
    return result.scalar() or 0


async def _count_teacher_substitutions_this_week(
    teacher_id: uuid.UUID,
    target_date: date,
    db: AsyncSession,
) -> int:
    """Count substitutions assigned to a teacher in the same ISO week."""
    # Calculate week start (Monday) and end (Sunday)
    week_start = target_date - timedelta(days=target_date.weekday())
    week_end = week_start + timedelta(days=6)
    result = await db.execute(
        select(func.count()).select_from(Substitution).where(
            and_(
                Substitution.substitute_teacher_id == teacher_id,
                Substitution.date >= week_start,
                Substitution.date <= week_end,
                Substitution.status != SubstitutionStatus.rejected,
            )
        )
    )
    return result.scalar() or 0


async def _get_teacher_subject_ids(
    teacher_id: uuid.UUID,
    school_id: uuid.UUID,
    db: AsyncSession,
) -> List[uuid.UUID]:
    """Get subject IDs a teacher is qualified for (from curriculum entries)."""
    result = await db.execute(
        select(CurriculumEntry.subject_id).where(
            CurriculumEntry.teacher_id == teacher_id,
        ).distinct()
    )
    return [row[0] for row in result.fetchall()]


async def _rank_candidates(
    candidates: List[Teacher],
    slot: TimetableSlot,
    timetable_id: uuid.UUID,
    target_date: date,
    db: AsyncSession,
) -> List[SubstituteSuggestion]:
    """Rank candidate teachers for a slot and return top 5."""
    scored = []
    for teacher in candidates:
        score = 0.0
        reasons = []

        # 1. Same subject qualification (highest priority: +50)
        teacher_subjects = await _get_teacher_subject_ids(teacher.id, teacher.school_id, db)
        if slot.subject_id in teacher_subjects:
            score += 50.0
            reasons.append("Teaches same subject")

        # 2. Fewest hours that day (max +30, inversely proportional)
        day_of_week = target_date.isoweekday()
        hours_today = await _count_teacher_hours_on_date(teacher.id, timetable_id, day_of_week, db)
        # Fewer hours = higher score; 0 hours → +30, 6+ hours → +0
        hour_score = max(0.0, 30.0 - (hours_today * 5.0))
        score += hour_score
        reasons.append("{} lessons today".format(hours_today))

        # 3. Fewest substitutions this week (max +20, inversely proportional)
        subs_this_week = await _count_teacher_substitutions_this_week(teacher.id, target_date, db)
        sub_score = max(0.0, 20.0 - (subs_this_week * 5.0))
        score += sub_score
        if subs_this_week > 0:
            reasons.append("{} substitutions this week".format(subs_this_week))
        else:
            reasons.append("No substitutions this week")

        teacher_name = "{} {}".format(teacher.first_name, teacher.last_name)
        scored.append(SubstituteSuggestion(
            teacher_id=teacher.id,
            teacher_name=teacher_name,
            score=round(score, 1),
            reasons=reasons,
        ))

    # Sort by score descending, return top 5
    scored.sort(key=lambda s: s.score, reverse=True)
    return scored[:5]


@router.post("/suggest", response_model=SuggestResponse)
async def suggest_substitutes(data: SuggestRequest, db: AsyncSession = Depends(get_db)):
    """
    Given an absence_id, return ranked substitute teacher suggestions per affected slot.

    Algorithm:
    1. Find all timetable slots affected by the absence
    2. For each slot, find teachers who are free, not absent, and active
    3. Rank by: subject match > fewest hours today > fewest subs this week
    4. Return top 5 per slot
    """
    # Load absence
    result = await db.execute(select(TeacherAbsence).where(TeacherAbsence.id == data.absence_id))
    absence = result.scalar_one_or_none()
    if not absence:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Absence not found")

    # Get affected slots
    affected_slots = await _get_affected_slots(absence, db)
    if not affected_slots:
        return SuggestResponse(absence_id=absence.id, slots=[])

    # Get the active timetable
    timetable_result = await db.execute(
        select(Timetable).where(
            and_(
                Timetable.school_id == absence.school_id,
                Timetable.is_active == True,
            )
        )
    )
    timetable = timetable_result.scalar_one_or_none()

    # Get absent teachers for that date
    absent_teacher_ids = await _get_absent_teacher_ids(absence.school_id, absence.date, db)

    # Get all active teachers in the school
    all_teachers_result = await db.execute(
        select(Teacher).where(
            and_(
                Teacher.school_id == absence.school_id,
                Teacher.is_active == True,
            )
        )
    )
    all_active_teachers = list(all_teachers_result.scalars().all())

    slot_suggestions_list = []
    for slot in affected_slots:
        # Get teachers busy at this slot
        busy_teacher_ids = await _get_teachers_busy_at_slot(
            absence.school_id, timetable.id, slot.day_of_week, slot.period_id, db
        )

        # Filter candidates: active, not busy, not absent, not the original teacher
        candidates = [
            t for t in all_active_teachers
            if t.id not in busy_teacher_ids
            and t.id not in absent_teacher_ids
            and t.id != absence.teacher_id
        ]

        # Rank candidates
        suggestions = await _rank_candidates(candidates, slot, timetable.id, absence.date, db)

        slot_suggestions_list.append(SlotSuggestions(
            timetable_slot_id=slot.id,
            day_of_week=slot.day_of_week,
            period_id=slot.period_id,
            class_group_id=slot.class_group_id,
            subject_id=slot.subject_id,
            suggestions=suggestions,
        ))

    return SuggestResponse(absence_id=absence.id, slots=slot_suggestions_list)


@router.post("/absences/auto-substitute", response_model=AutoSubstituteResponse)
async def auto_substitute(data: AutoSubstituteRequest, db: AsyncSession = Depends(get_db)):
    """
    Given an absence_id, automatically create substitutions using the top suggestion per slot.
    """
    # Load absence
    result = await db.execute(select(TeacherAbsence).where(TeacherAbsence.id == data.absence_id))
    absence = result.scalar_one_or_none()
    if not absence:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Absence not found")

    # Get affected slots
    affected_slots = await _get_affected_slots(absence, db)
    if not affected_slots:
        return AutoSubstituteResponse(
            absence_id=absence.id, substitutions_created=0, substitutions=[]
        )

    # Get the active timetable
    timetable_result = await db.execute(
        select(Timetable).where(
            and_(
                Timetable.school_id == absence.school_id,
                Timetable.is_active == True,
            )
        )
    )
    timetable = timetable_result.scalar_one_or_none()

    # Get absent teachers for that date
    absent_teacher_ids = await _get_absent_teacher_ids(absence.school_id, absence.date, db)

    # Get all active teachers in the school
    all_teachers_result = await db.execute(
        select(Teacher).where(
            and_(
                Teacher.school_id == absence.school_id,
                Teacher.is_active == True,
            )
        )
    )
    all_active_teachers = list(all_teachers_result.scalars().all())

    # Track teachers we've already assigned in this batch to avoid double-booking
    assigned_teacher_slots = set()  # set of (teacher_id, period_id)

    created_substitutions = []
    for slot in affected_slots:
        busy_teacher_ids = await _get_teachers_busy_at_slot(
            absence.school_id, timetable.id, slot.day_of_week, slot.period_id, db
        )

        candidates = [
            t for t in all_active_teachers
            if t.id not in busy_teacher_ids
            and t.id not in absent_teacher_ids
            and t.id != absence.teacher_id
            and (t.id, slot.period_id) not in assigned_teacher_slots
        ]

        suggestions = await _rank_candidates(candidates, slot, timetable.id, absence.date, db)

        substitute_teacher_id = suggestions[0].teacher_id if suggestions else None

        substitution = Substitution(
            school_id=absence.school_id,
            absence_id=absence.id,
            original_teacher_id=absence.teacher_id,
            substitute_teacher_id=substitute_teacher_id,
            timetable_slot_id=slot.id,
            date=absence.date,
            day_of_week=slot.day_of_week,
            period_id=slot.period_id,
            class_group_id=slot.class_group_id,
            subject_id=slot.subject_id,
            room_id=slot.room_id,
            status=SubstitutionStatus.pending,
        )
        db.add(substitution)

        if substitute_teacher_id:
            assigned_teacher_slots.add((substitute_teacher_id, slot.period_id))

        created_substitutions.append(substitution)

    await db.flush()
    for sub in created_substitutions:
        await db.refresh(sub)

    return AutoSubstituteResponse(
        absence_id=absence.id,
        substitutions_created=len(created_substitutions),
        substitutions=[SubstitutionResponse.model_validate(sub) for sub in created_substitutions],
    )
