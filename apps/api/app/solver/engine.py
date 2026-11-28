"""
Timetable solver engine.

Orchestrates data loading, strategy execution, and result persistence.
"""
import logging
import time
import uuid
from dataclasses import dataclass, field
from typing import Any, Callable, Dict, List, Optional, Tuple

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.academic import AcademicYear
from app.models.bell_schedule import BellSchedule, Period, PeriodType
from app.models.class_group import ClassGroup
from app.models.constraint import Constraint
from app.models.curriculum import CurriculumEntry
from app.models.room import Room
from app.models.school import School
from app.models.subject import Subject
from app.models.teacher import Teacher
from app.models.timetable import Timetable, TimetableSlot, TimetableStatus
from app.solver.constraints import Activity, ConstraintChecker, ConstraintRule, Violation

logger = logging.getLogger(__name__)


@dataclass
class RoomInfo:
    """Lightweight room data for solver use."""
    id: uuid.UUID
    name: str
    room_type: str
    capacity: int


@dataclass
class PeriodInfo:
    """Lightweight period data for solver use."""
    id: uuid.UUID
    order_num: int
    label: Optional[str] = None


STRATEGY_MAP = {}  # type: Dict[str, Any]  # populated after import below


class SolverEngine:
    """
    Main solver engine that generates a timetable.

    Usage::

        engine = SolverEngine(db=session, timetable=timetable_obj)
        await engine.solve()
    """

    def __init__(self, db: AsyncSession, timetable: Timetable) -> None:
        self.db = db
        self.timetable = timetable

        # In-memory data populated by _load_data
        self.activities = []  # type: List[Activity]
        self.rooms = []  # type: List[RoomInfo]
        self.week_days = []  # type: List[int]
        self.periods = []  # type: List[PeriodInfo]
        self.constraint_checker = None  # type: Optional[ConstraintChecker]
        self.progress_callback = None  # type: Optional[Callable]

        # Internal lookup tables
        self._period_order_to_id = {}  # type: Dict[int, uuid.UUID]
        self._curriculum_entries = []  # type: List[CurriculumEntry]
        self._constraints_db = []  # type: List[Constraint]

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    async def solve(self) -> None:
        """Run the solver: load data, execute strategy, persist results."""
        start_time = time.time()

        try:
            self.timetable.status = TimetableStatus.generating
            await self.db.flush()

            # 1. Load all data from DB
            await self._load_data()

            # 2. Build activities from curriculum entries
            self.activities = self._create_activities(self._curriculum_entries)
            if not self.activities:
                logger.warning("No activities to schedule for timetable %s", self.timetable.id)
                self.timetable.status = TimetableStatus.ready
                self.timetable.score = 100.0
                self.timetable.generation_time_seconds = round(time.time() - start_time, 2)
                return

            # 3. Convert DB constraints to ConstraintRule list
            constraint_rules = self._create_constraint_rules(self._constraints_db)

            # 4. Create ConstraintChecker
            self.constraint_checker = ConstraintChecker(
                activities=self.activities,
                constraint_rules=constraint_rules,
                week_days=self.week_days,
                periods=[p.order_num for p in self.periods],
                rooms=self.rooms,
            )

            # 5. Select and run strategy
            strategy_name = (
                self.timetable.solver_strategy.value
                if self.timetable.solver_strategy
                else "A"
            )
            strategy_cls = STRATEGY_MAP.get(strategy_name)
            if strategy_cls is None:
                from app.solver.strategies import StrategyA
                strategy_cls = StrategyA

            strategy = strategy_cls(
                activities=self.activities,
                rooms=self.rooms,
                week_days=self.week_days,
                periods=[p.order_num for p in self.periods],
                constraint_checker=self.constraint_checker,
                progress_callback=self.progress_callback,
            )

            # For Strategy C, load existing placements
            if strategy_name == "C":
                existing = await self._load_existing_placements()
                strategy.set_initial_placements(existing)

            placements = strategy.generate()

            # 6. Write results
            await self._write_results(placements)

            # 7. Score and status
            score = self.constraint_checker.calculate_score(placements)
            elapsed = time.time() - start_time

            self.timetable.status = TimetableStatus.ready
            self.timetable.score = round(score, 2)
            self.timetable.generation_time_seconds = round(elapsed, 2)

            logger.info(
                "Timetable %s generated in %.2fs  score=%.1f  activities=%d  placed=%d",
                self.timetable.id,
                elapsed,
                score,
                len(self.activities),
                len(placements),
            )

        except Exception:
            self.timetable.status = TimetableStatus.draft
            raise

    # ------------------------------------------------------------------
    # Data loading
    # ------------------------------------------------------------------

    async def _load_data(self) -> None:
        """Load all required data for solving from the database."""
        school_id = self.timetable.school_id
        academic_year_id = self.timetable.academic_year_id

        # School -> week_days
        school_result = await self.db.execute(
            select(School).where(School.id == school_id)
        )
        school = school_result.scalar_one()
        self.week_days = list(school.week_days or [1, 2, 3, 4, 5, 6])

        # BellSchedule -> Periods (lesson-type only, sorted)
        bs_result = await self.db.execute(
            select(BellSchedule)
            .options(selectinload(BellSchedule.periods))
            .where(BellSchedule.id == self.timetable.bell_schedule_id)
        )
        bell_schedule = bs_result.scalar_one()
        lesson_periods = sorted(
            [p for p in bell_schedule.periods if p.period_type == PeriodType.lesson],
            key=lambda p: p.order_num,
        )
        self.periods = [
            PeriodInfo(id=p.id, order_num=p.order_num, label=p.label)
            for p in lesson_periods
        ]
        self._period_order_to_id = {p.order_num: p.id for p in self.periods}

        # Curriculum entries for this academic year & school
        ce_result = await self.db.execute(
            select(CurriculumEntry).where(
                CurriculumEntry.school_id == school_id,
                CurriculumEntry.academic_year_id == academic_year_id,
            )
        )
        self._curriculum_entries = list(ce_result.scalars().all())

        # Constraints (active only)
        con_result = await self.db.execute(
            select(Constraint).where(
                Constraint.school_id == school_id,
                Constraint.is_active == True,  # noqa: E712
            )
        )
        self._constraints_db = list(con_result.scalars().all())

        # Rooms (active only)
        room_result = await self.db.execute(
            select(Room).where(
                Room.school_id == school_id,
                Room.is_active == True,  # noqa: E712
            )
        )
        self.rooms = [
            RoomInfo(
                id=r.id,
                name=r.name,
                room_type=r.room_type.value if r.room_type else "classroom",
                capacity=r.capacity,
            )
            for r in room_result.scalars().all()
        ]

    # ------------------------------------------------------------------
    # Activity creation
    # ------------------------------------------------------------------

    def _create_activities(self, curriculum_entries: List[CurriculumEntry]) -> List[Activity]:
        """
        Convert CurriculumEntry rows into Activity objects.

        Each CurriculumEntry with hours_per_week=N produces N Activity objects,
        one per lesson instance in the week.
        """
        activities = []  # type: List[Activity]
        idx = 0
        for ce in curriculum_entries:
            for _ in range(ce.hours_per_week):
                activities.append(Activity(
                    index=idx,
                    curriculum_entry_id=ce.id,
                    class_group_id=ce.class_group_id,
                    subject_id=ce.subject_id,
                    teacher_id=ce.teacher_id,
                    preferred_room_id=ce.preferred_room_id,
                    requires_room_type=ce.requires_room_type,
                    student_group_id=ce.student_group_id,
                ))
                idx += 1
        return activities

    # ------------------------------------------------------------------
    # Constraint rule creation
    # ------------------------------------------------------------------

    def _create_constraint_rules(self, constraints: List[Constraint]) -> List[ConstraintRule]:
        """Convert DB Constraint objects to ConstraintRule dataclasses."""
        rules = []  # type: List[ConstraintRule]
        for c in constraints:
            rules.append(ConstraintRule(
                constraint_id=c.id,
                constraint_type=c.constraint_type.value,
                target_type=c.target_type.value,
                target_id=c.target_id,
                parameters=c.parameters or {},
                weight=c.weight,
            ))
        return rules

    # ------------------------------------------------------------------
    # Result persistence
    # ------------------------------------------------------------------

    async def _write_results(
        self, placements: Dict[int, Tuple[int, int, uuid.UUID]]
    ) -> None:
        """
        Convert placements to TimetableSlot objects and persist.

        placements: {activity_index: (day, period_order, room_id)}
        """
        timetable_id = self.timetable.id

        # Delete old slots
        await self.db.execute(
            delete(TimetableSlot).where(
                TimetableSlot.timetable_id == timetable_id,
                TimetableSlot.is_manual == False,  # noqa: E712
            )
        )

        # Build new slots
        for act_idx, (day, period_order, room_id) in placements.items():
            act = self.activities[act_idx]
            period_id = self._period_order_to_id.get(period_order)
            if period_id is None:
                logger.warning(
                    "No period_id for order_num=%d, skipping activity %d",
                    period_order, act_idx,
                )
                continue

            slot = TimetableSlot(
                timetable_id=timetable_id,
                day_of_week=day,
                period_id=period_id,
                class_group_id=act.class_group_id,
                subject_id=act.subject_id,
                teacher_id=act.teacher_id,
                room_id=room_id,
                student_group_id=act.student_group_id,
                is_pinned=False,
                is_manual=False,
            )
            self.db.add(slot)

        await self.db.flush()

    # ------------------------------------------------------------------
    # Existing placements loader (for Strategy C)
    # ------------------------------------------------------------------

    async def _load_existing_placements(self) -> Dict[int, Tuple[int, int, uuid.UUID]]:
        """Load current TimetableSlot rows and map them back to activity indices."""
        result = await self.db.execute(
            select(TimetableSlot)
            .options(selectinload(TimetableSlot.period))
            .where(TimetableSlot.timetable_id == self.timetable.id)
        )
        slots = list(result.scalars().all())

        # Build lookup: (class_group_id, subject_id, teacher_id, student_group_id) -> [activity indices]
        activity_lookup = {}  # type: Dict[Tuple, List[int]]
        for act in self.activities:
            key = (act.class_group_id, act.subject_id, act.teacher_id, act.student_group_id)
            activity_lookup.setdefault(key, []).append(act.index)

        placements = {}  # type: Dict[int, Tuple[int, int, uuid.UUID]]
        used_indices = set()  # type: set
        for slot in slots:
            key = (slot.class_group_id, slot.subject_id, slot.teacher_id, slot.student_group_id)
            candidates = activity_lookup.get(key, [])
            for c in candidates:
                if c not in used_indices:
                    period_order = slot.period.order_num if slot.period else 1
                    placements[c] = (slot.day_of_week, period_order, slot.room_id)
                    used_indices.add(c)
                    break

        return placements


# ------------------------------------------------------------------
# Lazy import and register strategies
# ------------------------------------------------------------------

def _register_strategies() -> None:
    """Import strategies and populate STRATEGY_MAP (avoids circular imports)."""
    from app.solver.strategies import (
        StrategyA,
        StrategyB,
        StrategyC,
        StrategyD,
        StrategyE,
    )
    STRATEGY_MAP.update({
        "A": StrategyA,
        "B": StrategyB,
        "C": StrategyC,
        "D": StrategyD,
        "E": StrategyE,
    })


_register_strategies()
