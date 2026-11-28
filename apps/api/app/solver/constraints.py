"""
Constraint checker for timetable solving (in-memory).

Evaluates placements against all defined constraints
and returns violations and satisfaction scores.

Works with in-memory data structures during solving — no DB queries.
"""
import uuid
from collections import defaultdict
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Set, Tuple


# ---------------------------------------------------------------------------
# In-memory data structures used by the solver
# ---------------------------------------------------------------------------

@dataclass
class Activity:
    """A single lesson to place (one per curriculum hour_per_week)."""
    index: int
    curriculum_entry_id: uuid.UUID
    class_group_id: uuid.UUID
    subject_id: uuid.UUID
    teacher_id: uuid.UUID
    preferred_room_id: Optional[uuid.UUID] = None
    requires_room_type: Optional[str] = None
    student_group_id: Optional[uuid.UUID] = None


@dataclass
class ConstraintRule:
    """A single constraint rule loaded from the DB before solving starts."""
    constraint_id: uuid.UUID
    constraint_type: str
    target_type: str
    target_id: Optional[uuid.UUID]
    parameters: Dict
    weight: float  # 0.0 to 100.0


@dataclass
class Violation:
    """A detected constraint violation."""
    constraint_id: uuid.UUID
    constraint_type: str
    message: str
    weight: float
    activity_index: int
    day: int
    period: int


# Sentinel UUID for hard-constraint violations (not from DB).
_HARD_CONSTRAINT_ID = uuid.UUID("00000000-0000-0000-0000-000000000000")


# ---------------------------------------------------------------------------
# ConstraintChecker
# ---------------------------------------------------------------------------

class ConstraintChecker:
    """
    Checks timetable placements against defined constraints.

    All operations are pure in-memory — no async, no DB access.
    """

    def __init__(
        self,
        rules: List[ConstraintRule],
        activities: List[Activity],
        week_days: List[int],
        num_periods: int,
    ) -> None:
        self.rules = rules
        self.activities = activities
        self.week_days = week_days
        self.num_periods = num_periods

        # Quick lookup: index -> Activity
        self._activity_map: Dict[int, Activity] = {a.index: a for a in activities}

        # Pre-index rules by constraint type for fast access.
        self._rules_by_type: Dict[str, List[ConstraintRule]] = defaultdict(list)
        for r in rules:
            self._rules_by_type[r.constraint_type].append(r)

    # ------------------------------------------------------------------
    # Helper: lookups on current_placements
    # ------------------------------------------------------------------

    def _get_activities_at_time(
        self,
        day: int,
        period: int,
        placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
    ) -> List[int]:
        """Return activity indices placed at (day, period)."""
        result = []  # type: List[int]
        for idx, (d, p, _) in placements.items():
            if d == day and p == period:
                result.append(idx)
        return result

    def _get_teacher_schedule(
        self,
        teacher_id: uuid.UUID,
        placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
    ) -> List[Tuple[int, int, int]]:
        """Return [(activity_index, day, period)] for a teacher, sorted by (day, period)."""
        schedule = []  # type: List[Tuple[int, int, int]]
        for idx, (d, p, _) in placements.items():
            act = self._activity_map.get(idx)
            if act is not None and act.teacher_id == teacher_id:
                schedule.append((idx, d, p))
        schedule.sort(key=lambda x: (x[1], x[2]))
        return schedule

    def _get_class_schedule(
        self,
        class_group_id: uuid.UUID,
        placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
    ) -> List[Tuple[int, int, int]]:
        """Return [(activity_index, day, period)] for a class group, sorted."""
        schedule = []  # type: List[Tuple[int, int, int]]
        for idx, (d, p, _) in placements.items():
            act = self._activity_map.get(idx)
            if act is not None and act.class_group_id == class_group_id:
                schedule.append((idx, d, p))
        schedule.sort(key=lambda x: (x[1], x[2]))
        return schedule

    def _get_room_schedule(
        self,
        room_id: uuid.UUID,
        placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
    ) -> List[Tuple[int, int, int]]:
        """Return [(activity_index, day, period)] for a room, sorted."""
        schedule = []  # type: List[Tuple[int, int, int]]
        for idx, (d, p, r) in placements.items():
            if r == room_id:
                schedule.append((idx, d, p))
        schedule.sort(key=lambda x: (x[1], x[2]))
        return schedule

    def _get_subject_placements_for_class(
        self,
        subject_id: uuid.UUID,
        class_group_id: uuid.UUID,
        placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
    ) -> List[Tuple[int, int, int]]:
        """Return [(activity_index, day, period)] for a subject+class combo."""
        result = []  # type: List[Tuple[int, int, int]]
        for idx, (d, p, _) in placements.items():
            act = self._activity_map.get(idx)
            if act is not None and act.subject_id == subject_id and act.class_group_id == class_group_id:
                result.append((idx, d, p))
        result.sort(key=lambda x: (x[1], x[2]))
        return result

    def _count_consecutive(
        self,
        day: int,
        periods_on_day: List[int],
    ) -> int:
        """Return the longest run of consecutive periods in the sorted list."""
        if not periods_on_day:
            return 0
        periods_sorted = sorted(periods_on_day)
        max_run = 1
        current_run = 1
        for i in range(1, len(periods_sorted)):
            if periods_sorted[i] == periods_sorted[i - 1] + 1:
                current_run += 1
                if current_run > max_run:
                    max_run = current_run
            else:
                current_run = 1
        return max_run

    def _count_gaps(self, periods_on_day: List[int]) -> int:
        """Count empty slots between first and last occupied period."""
        if len(periods_on_day) < 2:
            return 0
        periods_sorted = sorted(periods_on_day)
        total_span = periods_sorted[-1] - periods_sorted[0] + 1
        return total_span - len(set(periods_sorted))

    # ------------------------------------------------------------------
    # Rule applicability helpers
    # ------------------------------------------------------------------

    def _rule_applies_to_activity(self, rule: ConstraintRule, act: Activity) -> bool:
        """Check whether a rule's target matches a given activity."""
        tt = rule.target_type
        tid = rule.target_id

        if tt == "global":
            return True
        if tt == "teacher" and tid == act.teacher_id:
            return True
        if tt == "class" and tid == act.class_group_id:
            return True
        if tt == "room":
            # Room rules apply to any activity that might use the room
            return True
        if tt == "subject" and tid == act.subject_id:
            return True
        return False

    # ------------------------------------------------------------------
    # Hard constraint checks (always enforced)
    # ------------------------------------------------------------------

    def get_hard_conflicts(
        self,
        activity_index: int,
        day: int,
        period: int,
        room_id: Optional[uuid.UUID],
        current_placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
    ) -> List[int]:
        """
        Return activity indices that hard-conflict with placing
        *activity_index* at (day, period, room_id).

        Hard conflicts:
        - Same teacher at same (day, period)
        - Same room at same (day, period)
        - Same class group at same (day, period)
        """
        act = self._activity_map.get(activity_index)
        if act is None:
            return []

        conflicts = []  # type: List[int]
        seen = set()  # type: Set[int]

        for other_idx in self._get_activities_at_time(day, period, current_placements):
            if other_idx == activity_index:
                continue
            other = self._activity_map.get(other_idx)
            if other is None:
                continue

            # Teacher clash
            if other.teacher_id == act.teacher_id and other_idx not in seen:
                conflicts.append(other_idx)
                seen.add(other_idx)
                continue

            # Class clash
            if other.class_group_id == act.class_group_id and other_idx not in seen:
                conflicts.append(other_idx)
                seen.add(other_idx)
                continue

            # Room clash
            if room_id is not None:
                _, _, other_room = current_placements[other_idx]
                if other_room == room_id and other_idx not in seen:
                    conflicts.append(other_idx)
                    seen.add(other_idx)
                    continue

        return conflicts

    def _check_hard_constraints(
        self,
        activity_index: int,
        day: int,
        period: int,
        room_id: Optional[uuid.UUID],
        current_placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
    ) -> List[Violation]:
        """Return violations for teacher/room/class clashes."""
        act = self._activity_map.get(activity_index)
        if act is None:
            return []

        violations = []  # type: List[Violation]

        for other_idx in self._get_activities_at_time(day, period, current_placements):
            if other_idx == activity_index:
                continue
            other = self._activity_map.get(other_idx)
            if other is None:
                continue

            if other.teacher_id == act.teacher_id:
                violations.append(Violation(
                    constraint_id=_HARD_CONSTRAINT_ID,
                    constraint_type="teacher_clash",
                    message="Teacher %s has two lessons at day %d period %d" % (act.teacher_id, day, period),
                    weight=100.0,
                    activity_index=activity_index,
                    day=day,
                    period=period,
                ))

            if other.class_group_id == act.class_group_id:
                violations.append(Violation(
                    constraint_id=_HARD_CONSTRAINT_ID,
                    constraint_type="class_clash",
                    message="Class %s has two lessons at day %d period %d" % (act.class_group_id, day, period),
                    weight=100.0,
                    activity_index=activity_index,
                    day=day,
                    period=period,
                ))

            if room_id is not None:
                _, _, other_room = current_placements[other_idx]
                if other_room == room_id:
                    violations.append(Violation(
                        constraint_id=_HARD_CONSTRAINT_ID,
                        constraint_type="room_clash",
                        message="Room %s double-booked at day %d period %d" % (room_id, day, period),
                        weight=100.0,
                        activity_index=activity_index,
                        day=day,
                        period=period,
                    ))

        return violations

    # ------------------------------------------------------------------
    # Individual constraint-type checkers
    # ------------------------------------------------------------------

    def _check_teacher_unavailable(
        self,
        rule: ConstraintRule,
        act: Activity,
        day: int,
        period: int,
        room_id: Optional[uuid.UUID],
        placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
        activity_index: int,
    ) -> List[Violation]:
        if rule.target_type != "teacher" or rule.target_id != act.teacher_id:
            return []
        params = rule.parameters or {}
        days = params.get("days", [])  # type: List[int]
        periods = params.get("periods", [])  # type: List[int]
        if day in days:
            if not periods or period in periods:
                return [Violation(
                    constraint_id=rule.constraint_id,
                    constraint_type=rule.constraint_type,
                    message="Teacher unavailable on day %d period %d" % (day, period),
                    weight=rule.weight,
                    activity_index=activity_index,
                    day=day,
                    period=period,
                )]
        return []

    def _check_room_unavailable(
        self,
        rule: ConstraintRule,
        act: Activity,
        day: int,
        period: int,
        room_id: Optional[uuid.UUID],
        placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
        activity_index: int,
    ) -> List[Violation]:
        if rule.target_type != "room" or rule.target_id != room_id:
            return []
        params = rule.parameters or {}
        days = params.get("days", [])  # type: List[int]
        periods = params.get("periods", [])  # type: List[int]
        if day in days:
            if not periods or period in periods:
                return [Violation(
                    constraint_id=rule.constraint_id,
                    constraint_type=rule.constraint_type,
                    message="Room unavailable on day %d period %d" % (day, period),
                    weight=rule.weight,
                    activity_index=activity_index,
                    day=day,
                    period=period,
                )]
        return []

    def _check_class_unavailable(
        self,
        rule: ConstraintRule,
        act: Activity,
        day: int,
        period: int,
        room_id: Optional[uuid.UUID],
        placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
        activity_index: int,
    ) -> List[Violation]:
        if rule.target_type != "class" or rule.target_id != act.class_group_id:
            return []
        params = rule.parameters or {}
        days = params.get("days", [])  # type: List[int]
        periods = params.get("periods", [])  # type: List[int]
        if day in days:
            if not periods or period in periods:
                return [Violation(
                    constraint_id=rule.constraint_id,
                    constraint_type=rule.constraint_type,
                    message="Class unavailable on day %d period %d" % (day, period),
                    weight=rule.weight,
                    activity_index=activity_index,
                    day=day,
                    period=period,
                )]
        return []

    def _check_subject_max_per_day(
        self,
        rule: ConstraintRule,
        act: Activity,
        day: int,
        period: int,
        room_id: Optional[uuid.UUID],
        placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
        activity_index: int,
    ) -> List[Violation]:
        """Max occurrences of a subject per day for a class."""
        # Rule can target a subject or a class; we check the combo.
        if rule.target_type == "subject" and rule.target_id != act.subject_id:
            return []
        if rule.target_type == "class" and rule.target_id != act.class_group_id:
            return []

        params = rule.parameters or {}
        max_count = params.get("max_count", 1)

        # Count how many of this subject+class are already on this day
        count = 0
        for idx, (d, p, _) in placements.items():
            if idx == activity_index:
                continue
            other = self._activity_map.get(idx)
            if other is None:
                continue
            if (
                d == day
                and other.subject_id == act.subject_id
                and other.class_group_id == act.class_group_id
            ):
                count += 1

        # +1 for the activity we are about to place
        if count + 1 > max_count:
            return [Violation(
                constraint_id=rule.constraint_id,
                constraint_type=rule.constraint_type,
                message="Subject has %d lessons on day %d (max %d)" % (count + 1, day, max_count),
                weight=rule.weight,
                activity_index=activity_index,
                day=day,
                period=period,
            )]
        return []

    def _check_subject_min_gap(
        self,
        rule: ConstraintRule,
        act: Activity,
        day: int,
        period: int,
        room_id: Optional[uuid.UUID],
        placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
        activity_index: int,
    ) -> List[Violation]:
        """Minimum periods gap between same-subject lessons for the same class."""
        if rule.target_type == "subject" and rule.target_id != act.subject_id:
            return []
        if rule.target_type == "class" and rule.target_id != act.class_group_id:
            return []

        params = rule.parameters or {}
        min_periods = params.get("min_periods", 2)

        violations = []  # type: List[Violation]
        for idx, (d, p, _) in placements.items():
            if idx == activity_index:
                continue
            other = self._activity_map.get(idx)
            if other is None:
                continue
            if (
                d == day
                and other.subject_id == act.subject_id
                and other.class_group_id == act.class_group_id
            ):
                gap = abs(period - p)
                if gap < min_periods:
                    violations.append(Violation(
                        constraint_id=rule.constraint_id,
                        constraint_type=rule.constraint_type,
                        message="Subject gap %d < required %d on day %d" % (gap, min_periods, day),
                        weight=rule.weight,
                        activity_index=activity_index,
                        day=day,
                        period=period,
                    ))
        return violations

    def _check_max_consecutive_lessons(
        self,
        rule: ConstraintRule,
        act: Activity,
        day: int,
        period: int,
        room_id: Optional[uuid.UUID],
        placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
        activity_index: int,
    ) -> List[Violation]:
        """Max consecutive lessons for a teacher or class."""
        params = rule.parameters or {}
        max_count = params.get("max_count", 4)

        # Determine whose schedule to check
        if rule.target_type == "teacher":
            if rule.target_id != act.teacher_id:
                return []
            periods_on_day = []  # type: List[int]
            for idx, (d, p, _) in placements.items():
                if idx == activity_index:
                    continue
                o = self._activity_map.get(idx)
                if o is not None and d == day and o.teacher_id == act.teacher_id:
                    periods_on_day.append(p)
        elif rule.target_type == "class":
            if rule.target_id != act.class_group_id:
                return []
            periods_on_day = []
            for idx, (d, p, _) in placements.items():
                if idx == activity_index:
                    continue
                o = self._activity_map.get(idx)
                if o is not None and d == day and o.class_group_id == act.class_group_id:
                    periods_on_day.append(p)
        elif rule.target_type == "global":
            # Global: check for both teacher and class
            # We'll check for the teacher schedule (most common use-case)
            periods_on_day = []
            for idx, (d, p, _) in placements.items():
                if idx == activity_index:
                    continue
                o = self._activity_map.get(idx)
                if o is not None and d == day and o.teacher_id == act.teacher_id:
                    periods_on_day.append(p)
        else:
            return []

        # Add the period we are placing
        periods_on_day.append(period)
        consecutive = self._count_consecutive(day, periods_on_day)
        if consecutive > max_count:
            return [Violation(
                constraint_id=rule.constraint_id,
                constraint_type=rule.constraint_type,
                message="%d consecutive lessons on day %d (max %d)" % (consecutive, day, max_count),
                weight=rule.weight,
                activity_index=activity_index,
                day=day,
                period=period,
            )]
        return []

    def _check_max_gaps_per_day(
        self,
        rule: ConstraintRule,
        act: Activity,
        day: int,
        period: int,
        room_id: Optional[uuid.UUID],
        placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
        activity_index: int,
    ) -> List[Violation]:
        """Max gaps in a class's daily schedule."""
        if rule.target_type == "class" and rule.target_id != act.class_group_id:
            return []
        if rule.target_type == "global":
            pass  # applies to all
        elif rule.target_type != "class":
            return []

        params = rule.parameters or {}
        max_gaps = params.get("max_gaps", 1)

        periods_on_day = []  # type: List[int]
        for idx, (d, p, _) in placements.items():
            if idx == activity_index:
                continue
            o = self._activity_map.get(idx)
            if o is not None and d == day and o.class_group_id == act.class_group_id:
                periods_on_day.append(p)
        periods_on_day.append(period)

        gaps = self._count_gaps(periods_on_day)
        if gaps > max_gaps:
            return [Violation(
                constraint_id=rule.constraint_id,
                constraint_type=rule.constraint_type,
                message="Class has %d gaps on day %d (max %d)" % (gaps, day, max_gaps),
                weight=rule.weight,
                activity_index=activity_index,
                day=day,
                period=period,
            )]
        return []

    def _check_teacher_max_gaps(
        self,
        rule: ConstraintRule,
        act: Activity,
        day: int,
        period: int,
        room_id: Optional[uuid.UUID],
        placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
        activity_index: int,
    ) -> List[Violation]:
        """Max gaps for a teacher per day."""
        if rule.target_type != "teacher" or rule.target_id != act.teacher_id:
            return []

        params = rule.parameters or {}
        max_gaps = params.get("max_gaps", 2)

        periods_on_day = []  # type: List[int]
        for idx, (d, p, _) in placements.items():
            if idx == activity_index:
                continue
            o = self._activity_map.get(idx)
            if o is not None and d == day and o.teacher_id == act.teacher_id:
                periods_on_day.append(p)
        periods_on_day.append(period)

        gaps = self._count_gaps(periods_on_day)
        if gaps > max_gaps:
            return [Violation(
                constraint_id=rule.constraint_id,
                constraint_type=rule.constraint_type,
                message="Teacher has %d gaps on day %d (max %d)" % (gaps, day, max_gaps),
                weight=rule.weight,
                activity_index=activity_index,
                day=day,
                period=period,
            )]
        return []

    def _check_preferred_time(
        self,
        rule: ConstraintRule,
        act: Activity,
        day: int,
        period: int,
        room_id: Optional[uuid.UUID],
        placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
        activity_index: int,
    ) -> List[Violation]:
        """Soft preference — violation when NOT in preferred slots."""
        if not self._rule_applies_to_activity(rule, act):
            return []

        params = rule.parameters or {}
        pref_days = params.get("days", [])  # type: List[int]
        pref_periods = params.get("periods", [])  # type: List[int]

        in_preferred = True
        if pref_days and day not in pref_days:
            in_preferred = False
        if pref_periods and period not in pref_periods:
            in_preferred = False

        if not in_preferred:
            return [Violation(
                constraint_id=rule.constraint_id,
                constraint_type=rule.constraint_type,
                message="Not in preferred time (day %d, period %d)" % (day, period),
                weight=rule.weight,
                activity_index=activity_index,
                day=day,
                period=period,
            )]
        return []

    def _check_forbidden_time(
        self,
        rule: ConstraintRule,
        act: Activity,
        day: int,
        period: int,
        room_id: Optional[uuid.UUID],
        placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
        activity_index: int,
    ) -> List[Violation]:
        """Forbidden time for a target."""
        if not self._rule_applies_to_activity(rule, act):
            return []

        params = rule.parameters or {}
        forbidden_days = params.get("days", [])  # type: List[int]
        forbidden_periods = params.get("periods", [])  # type: List[int]

        if day in forbidden_days:
            if not forbidden_periods or period in forbidden_periods:
                return [Violation(
                    constraint_id=rule.constraint_id,
                    constraint_type=rule.constraint_type,
                    message="Forbidden time day %d period %d" % (day, period),
                    weight=rule.weight,
                    activity_index=activity_index,
                    day=day,
                    period=period,
                )]
        return []

    def _check_mandatory_time(
        self,
        rule: ConstraintRule,
        act: Activity,
        day: int,
        period: int,
        room_id: Optional[uuid.UUID],
        placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
        activity_index: int,
    ) -> List[Violation]:
        """Mandatory time — violation when placed at a time that is NOT the mandatory slot."""
        if not self._rule_applies_to_activity(rule, act):
            return []

        params = rule.parameters or {}
        mandatory_days = params.get("days", [])  # type: List[int]
        mandatory_periods = params.get("periods", [])  # type: List[int]

        is_ok = True
        if mandatory_days and day not in mandatory_days:
            is_ok = False
        if mandatory_periods and period not in mandatory_periods:
            is_ok = False

        if not is_ok:
            return [Violation(
                constraint_id=rule.constraint_id,
                constraint_type=rule.constraint_type,
                message="Must be at mandatory time, not day %d period %d" % (day, period),
                weight=rule.weight,
                activity_index=activity_index,
                day=day,
                period=period,
            )]
        return []

    def _check_room_requirement(
        self,
        rule: ConstraintRule,
        act: Activity,
        day: int,
        period: int,
        room_id: Optional[uuid.UUID],
        placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
        activity_index: int,
    ) -> List[Violation]:
        """Subject requires a specific room type."""
        params = rule.parameters or {}
        required_subject = params.get("subject_id")
        required_room_type = params.get("room_type")

        if required_subject is not None:
            # Compare as strings to handle UUID vs string
            if str(act.subject_id) != str(required_subject):
                return []

        # Check if activity has the wrong room type
        if required_room_type and act.requires_room_type != required_room_type:
            return [Violation(
                constraint_id=rule.constraint_id,
                constraint_type=rule.constraint_type,
                message="Subject requires room type '%s'" % required_room_type,
                weight=rule.weight,
                activity_index=activity_index,
                day=day,
                period=period,
            )]
        return []

    def _check_lesson_order(
        self,
        rule: ConstraintRule,
        act: Activity,
        day: int,
        period: int,
        room_id: Optional[uuid.UUID],
        placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
        activity_index: int,
    ) -> List[Violation]:
        """One subject must come before another on the same day."""
        params = rule.parameters or {}
        first_subject = params.get("first_subject_id")
        then_subject = params.get("then_subject_id")

        if first_subject is None or then_subject is None:
            return []

        first_str = str(first_subject)
        then_str = str(then_subject)
        act_subj_str = str(act.subject_id)

        # Only relevant if activity is one of the two subjects
        if act_subj_str != first_str and act_subj_str != then_str:
            return []

        # Check class scope (if rule targets a class) or just any class
        class_id = act.class_group_id

        # Collect periods for both subjects on this day for the same class
        first_periods = []  # type: List[int]
        then_periods = []  # type: List[int]

        for idx, (d, p, _) in placements.items():
            if d != day or idx == activity_index:
                continue
            o = self._activity_map.get(idx)
            if o is None or o.class_group_id != class_id:
                continue
            o_subj_str = str(o.subject_id)
            if o_subj_str == first_str:
                first_periods.append(p)
            elif o_subj_str == then_str:
                then_periods.append(p)

        # Add the current activity
        if act_subj_str == first_str:
            first_periods.append(period)
        elif act_subj_str == then_str:
            then_periods.append(period)

        # Violation: if any "then" period is before any "first" period
        if first_periods and then_periods:
            min_first = min(first_periods)
            min_then = min(then_periods)
            if min_then < min_first:
                return [Violation(
                    constraint_id=rule.constraint_id,
                    constraint_type=rule.constraint_type,
                    message="Lesson order violated on day %d: 'then' at period %d before 'first' at %d"
                            % (day, min_then, min_first),
                    weight=rule.weight,
                    activity_index=activity_index,
                    day=day,
                    period=period,
                )]
        return []

    def _check_same_day_requirement(
        self,
        rule: ConstraintRule,
        act: Activity,
        day: int,
        period: int,
        room_id: Optional[uuid.UUID],
        placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
        activity_index: int,
    ) -> List[Violation]:
        """Two subjects must be on the same day for the same class."""
        params = rule.parameters or {}
        subject_ids = [str(s) for s in params.get("subject_ids", [])]

        act_subj_str = str(act.subject_id)
        if act_subj_str not in subject_ids:
            return []

        class_id = act.class_group_id
        other_subject_strs = [s for s in subject_ids if s != act_subj_str]

        violations = []  # type: List[Violation]
        for other_subj_str in other_subject_strs:
            # Find if the other subject is placed for this class
            other_days = set()  # type: Set[int]
            for idx, (d, p, _) in placements.items():
                if idx == activity_index:
                    continue
                o = self._activity_map.get(idx)
                if o is None:
                    continue
                if str(o.subject_id) == other_subj_str and o.class_group_id == class_id:
                    other_days.add(d)

            # If the other subject is placed but not on this day, violation
            if other_days and day not in other_days:
                violations.append(Violation(
                    constraint_id=rule.constraint_id,
                    constraint_type=rule.constraint_type,
                    message="Subjects %s must be on same day but are on different days"
                            % (subject_ids,),
                    weight=rule.weight,
                    activity_index=activity_index,
                    day=day,
                    period=period,
                ))
        return violations

    def _check_different_day_requirement(
        self,
        rule: ConstraintRule,
        act: Activity,
        day: int,
        period: int,
        room_id: Optional[uuid.UUID],
        placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
        activity_index: int,
    ) -> List[Violation]:
        """Two subjects must be on different days for the same class."""
        params = rule.parameters or {}
        subject_ids = [str(s) for s in params.get("subject_ids", [])]

        act_subj_str = str(act.subject_id)
        if act_subj_str not in subject_ids:
            return []

        class_id = act.class_group_id
        other_subject_strs = [s for s in subject_ids if s != act_subj_str]

        violations = []  # type: List[Violation]
        for other_subj_str in other_subject_strs:
            for idx, (d, p, _) in placements.items():
                if idx == activity_index:
                    continue
                o = self._activity_map.get(idx)
                if o is None:
                    continue
                if str(o.subject_id) == other_subj_str and o.class_group_id == class_id and d == day:
                    violations.append(Violation(
                        constraint_id=rule.constraint_id,
                        constraint_type=rule.constraint_type,
                        message="Subjects %s must be on different days but both on day %d"
                                % (subject_ids, day),
                        weight=rule.weight,
                        activity_index=activity_index,
                        day=day,
                        period=period,
                    ))
                    break  # one violation per other-subject is enough
        return violations

    # ------------------------------------------------------------------
    # Dispatch table
    # ------------------------------------------------------------------

    def _dispatch_check(
        self,
        rule: ConstraintRule,
        act: Activity,
        day: int,
        period: int,
        room_id: Optional[uuid.UUID],
        placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
        activity_index: int,
    ) -> List[Violation]:
        """Route a rule to the correct checker."""
        ct = rule.constraint_type
        if ct == "teacher_unavailable":
            return self._check_teacher_unavailable(rule, act, day, period, room_id, placements, activity_index)
        elif ct == "room_unavailable":
            return self._check_room_unavailable(rule, act, day, period, room_id, placements, activity_index)
        elif ct == "class_unavailable":
            return self._check_class_unavailable(rule, act, day, period, room_id, placements, activity_index)
        elif ct == "subject_max_per_day":
            return self._check_subject_max_per_day(rule, act, day, period, room_id, placements, activity_index)
        elif ct == "subject_min_gap":
            return self._check_subject_min_gap(rule, act, day, period, room_id, placements, activity_index)
        elif ct == "max_consecutive_lessons":
            return self._check_max_consecutive_lessons(rule, act, day, period, room_id, placements, activity_index)
        elif ct == "max_gaps_per_day":
            return self._check_max_gaps_per_day(rule, act, day, period, room_id, placements, activity_index)
        elif ct == "teacher_max_gaps":
            return self._check_teacher_max_gaps(rule, act, day, period, room_id, placements, activity_index)
        elif ct == "preferred_time":
            return self._check_preferred_time(rule, act, day, period, room_id, placements, activity_index)
        elif ct == "forbidden_time":
            return self._check_forbidden_time(rule, act, day, period, room_id, placements, activity_index)
        elif ct == "mandatory_time":
            return self._check_mandatory_time(rule, act, day, period, room_id, placements, activity_index)
        elif ct == "room_requirement":
            return self._check_room_requirement(rule, act, day, period, room_id, placements, activity_index)
        elif ct == "lesson_order":
            return self._check_lesson_order(rule, act, day, period, room_id, placements, activity_index)
        elif ct == "same_day_requirement":
            return self._check_same_day_requirement(rule, act, day, period, room_id, placements, activity_index)
        elif ct == "different_day_requirement":
            return self._check_different_day_requirement(rule, act, day, period, room_id, placements, activity_index)
        return []

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def check_placement(
        self,
        activity_index: int,
        day: int,
        period: int,
        room_id: Optional[uuid.UUID],
        current_placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
    ) -> List[Violation]:
        """
        Check if placing activity at (day, period, room_id) violates any
        constraints.  Returns all violations (hard + soft).

        ``current_placements`` maps activity_index -> (day, period, room_id)
        and should NOT yet contain the activity being checked.
        """
        act = self._activity_map.get(activity_index)
        if act is None:
            return []

        violations = []  # type: List[Violation]

        # Hard constraints (always enforced)
        violations.extend(
            self._check_hard_constraints(activity_index, day, period, room_id, current_placements)
        )

        # Soft / configurable constraints
        for rule in self.rules:
            violations.extend(
                self._dispatch_check(rule, act, day, period, room_id, current_placements, activity_index)
            )

        return violations

    def calculate_score(
        self,
        current_placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
    ) -> float:
        """
        Return a 0.0–100.0 satisfaction score for the current timetable.

        Score = 100 - (weighted_violations / total_weight * 100).
        Hard-constraint violations are always weight 100.
        """
        all_violations = self.get_violations_report(current_placements)
        if not all_violations:
            return 100.0

        total_weight = sum(r.weight for r in self.rules) if self.rules else 0.0
        # Include hard constraint weight (each hard type counts as 100)
        hard_types_seen = set()  # type: Set[str]
        for v in all_violations:
            if v.constraint_id == _HARD_CONSTRAINT_ID:
                hard_types_seen.add(v.constraint_type)
        total_weight += len(hard_types_seen) * 100.0

        if total_weight == 0.0:
            return 100.0

        weighted_violations = sum(v.weight for v in all_violations)
        score = 100.0 - (weighted_violations / total_weight * 100.0)
        # Clamp to [0, 100]
        if score < 0.0:
            score = 0.0
        if score > 100.0:
            score = 100.0
        return score

    def get_violations_report(
        self,
        current_placements: Dict[int, Tuple[int, int, Optional[uuid.UUID]]],
    ) -> List[Violation]:
        """
        Return every violation in the current timetable.

        Iterates over all placed activities and checks each against
        the full rule set, then deduplicates symmetric hard-constraint
        violations (e.g. teacher-clash reported from both sides).
        """
        all_violations = []  # type: List[Violation]

        # For each placed activity, build a "placements without self" view
        # and run check_placement.
        for idx, (day, period, room_id) in current_placements.items():
            others = {k: v for k, v in current_placements.items() if k != idx}
            viol = self.check_placement(idx, day, period, room_id, others)
            all_violations.extend(viol)

        # Deduplicate hard-constraint clashes (reported from both sides).
        deduped = []  # type: List[Violation]
        seen_hard = set()  # type: Set[Tuple[str, int, int, str]]
        for v in all_violations:
            if v.constraint_id == _HARD_CONSTRAINT_ID:
                # Use a canonical key: (constraint_type, day, period, sorted pair implicit via message)
                key = (v.constraint_type, v.day, v.period, v.message)
                if key in seen_hard:
                    continue
                seen_hard.add(key)
            deduped.append(v)

        return deduped
