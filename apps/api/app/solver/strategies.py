"""
Solver strategies for timetable generation.

Strategy A: Recursive Swapping (FET-inspired) — core algorithm.
Strategy B: Extended A with heavy optimisation.
Strategy C: Improvement-only on existing placements.
Strategy D: A then C.
Strategy E: Best-of-multiple A, then intensive C.
"""
import logging
import random
import uuid
from typing import Any, Callable, Dict, List, Optional, Set, Tuple

from app.solver.constraints import Activity, ConstraintChecker

logger = logging.getLogger(__name__)

# Type alias for placements dict
Placements = Dict[int, Tuple[int, int, uuid.UUID]]


# ======================================================================
# Base
# ======================================================================

class BaseStrategy:
    """Base class for all solver strategies."""

    name = "base"  # type: str
    description = "Base strategy"  # type: str

    def __init__(
        self,
        activities: List[Activity],
        rooms: List[Any],
        week_days: List[int],
        periods: List[int],
        constraint_checker: ConstraintChecker,
        progress_callback: Optional[Callable] = None,
    ) -> None:
        self.activities = activities
        self.rooms = rooms  # List[RoomInfo]
        self.week_days = week_days
        self.periods = periods  # list of period order_nums (ints)
        self.checker = constraint_checker
        self.progress_callback = progress_callback

        # Pre-build room lookups
        self._rooms_by_type = {}  # type: Dict[str, List[Any]]
        for r in self.rooms:
            self._rooms_by_type.setdefault(r.room_type, []).append(r)
        self._room_ids = [r.id for r in self.rooms]

        # All (day, period) slots
        self._all_slots = [
            (d, p) for d in self.week_days for p in self.periods
        ]  # type: List[Tuple[int, int]]

    def generate(self) -> Placements:
        raise NotImplementedError

    def set_initial_placements(self, placements: Placements) -> None:
        """Override point for Strategy C to inject existing placements."""
        pass

    # ------------------------------------------------------------------
    # Shared helpers
    # ------------------------------------------------------------------

    def _find_best_room(
        self,
        activity: Activity,
        day: int,
        period: int,
        placements: Placements,
    ) -> Optional[uuid.UUID]:
        """
        Choose the best room for *activity* at *(day, period)*.

        Priority:
        1. Preferred room (if free)
        2. Rooms matching requires_room_type (if free)
        3. Any free room
        """
        occupied_rooms = set()  # type: Set[uuid.UUID]
        for idx, (d, p, r) in placements.items():
            if d == day and p == period:
                occupied_rooms.add(r)

        # 1. Preferred
        if activity.preferred_room_id is not None:
            if activity.preferred_room_id not in occupied_rooms:
                return activity.preferred_room_id

        # 2. Room type match
        if activity.requires_room_type:
            matching = self._rooms_by_type.get(activity.requires_room_type, [])
            for r in matching:
                if r.id not in occupied_rooms:
                    return r.id

        # 3. Any free room (prefer classrooms first, then others)
        for r in self.rooms:
            if r.id not in occupied_rooms:
                return r.id

        return None

    def _occupied_at(
        self, day: int, period: int, placements: Placements
    ) -> List[int]:
        """Return activity indices placed at the given (day, period)."""
        return [
            idx for idx, (d, p, _r) in placements.items()
            if d == day and p == period
        ]

    def _report_progress(self, placed: int, total: int, phase: str = "") -> None:
        if self.progress_callback is not None:
            self.progress_callback(placed, total, phase)

    # ------------------------------------------------------------------
    # Improvement pass (random swap hill-climbing)
    # ------------------------------------------------------------------

    def _improvement_pass(
        self,
        placements: Placements,
        iterations: int = 500,
    ) -> Placements:
        """
        Hill-climbing: randomly swap two placed activities; keep if score improves.
        """
        if len(placements) < 2:
            return placements

        best_score = self.checker.calculate_score(placements)
        placed_indices = list(placements.keys())

        no_improve_count = 0
        for _i in range(iterations):
            if no_improve_count > iterations // 3:
                break

            a, b = random.sample(placed_indices, 2)
            day_a, per_a, room_a = placements[a]
            day_b, per_b, room_b = placements[b]

            # Swap slots (keep rooms at their slots, swap activities)
            placements[a] = (day_b, per_b, room_b)
            placements[b] = (day_a, per_a, room_a)

            new_score = self.checker.calculate_score(placements)
            if new_score > best_score:
                best_score = new_score
                no_improve_count = 0
            else:
                # Revert
                placements[a] = (day_a, per_a, room_a)
                placements[b] = (day_b, per_b, room_b)
                no_improve_count += 1

        # Also try re-rooming: for each activity, see if a different room
        # at the same slot yields a better score.
        for idx in placed_indices:
            day, per, cur_room = placements[idx]
            act = self.activities[idx]
            best_room = cur_room
            for r in self.rooms:
                if r.id == cur_room:
                    continue
                placements[idx] = (day, per, r.id)
                s = self.checker.calculate_score(placements)
                if s > best_score:
                    best_score = s
                    best_room = r.id
            placements[idx] = (day, per, best_room)

        return placements


# ======================================================================
# Strategy A — Recursive Swapping (FET-inspired)
# ======================================================================

class StrategyA(BaseStrategy):
    """
    FET-inspired recursive-swapping placement.

    1. Sort activities by difficulty (most constrained first).
    2. For each activity, try to place in a valid slot.
    3. On conflict: recursively displace the lightest-conflicting
       occupant and re-place it elsewhere.
    4. After initial placement, run a short improvement pass.
    """

    name = "A"
    description = "Recursive swapping (FET-inspired)"

    MAX_DEPTH = 14
    IMPROVEMENT_ITERATIONS = 500

    def generate(self) -> Placements:
        placements = {}  # type: Placements
        sorted_acts = self._sort_activities(self.activities)
        max_calls = 2 * len(sorted_acts)

        call_counter = [0]  # mutable int wrapper for nested scope

        success_count = 0
        for act in sorted_acts:
            ok = self._recursive_place(
                act.index,
                placements,
                depth=0,
                max_depth=self.MAX_DEPTH,
                call_counter=call_counter,
                max_calls=max_calls,
            )
            if ok:
                success_count += 1
            self._report_progress(success_count, len(sorted_acts), "placing")

        logger.info(
            "Strategy A initial placement: %d/%d placed",
            len(placements),
            len(self.activities),
        )

        # Improvement
        placements = self._improvement_pass(
            placements, iterations=self.IMPROVEMENT_ITERATIONS
        )

        return placements

    # ------------------------------------------------------------------
    # Sorting
    # ------------------------------------------------------------------

    def _sort_activities(self, activities: List[Activity]) -> List[Activity]:
        """
        Sort activities by difficulty (hardest first):
        - Fewer available slots → harder
        - Requires specific room type → harder
        - Has preferred room → slightly harder
        """
        total_slots = len(self._all_slots)

        def difficulty_key(act):
            # type: (Activity) -> Tuple[int, int, int]
            # Count how many slots are hard-conflict-free (approximate: without room)
            # For speed, estimate using simple heuristics rather than full check.
            has_room_requirement = 1 if act.requires_room_type else 0
            has_preferred = 1 if act.preferred_room_id else 0

            # Count matching rooms
            if act.requires_room_type:
                matching_rooms = len(self._rooms_by_type.get(act.requires_room_type, []))
            else:
                matching_rooms = len(self.rooms)

            # Fewer matching rooms = harder (sort ascending on matching_rooms)
            # Has room requirement = harder (sort descending)
            return (matching_rooms, -has_room_requirement, -has_preferred)

        return sorted(activities, key=difficulty_key)

    # ------------------------------------------------------------------
    # Core recursive placement
    # ------------------------------------------------------------------

    def _recursive_place(
        self,
        activity_index: int,
        placements: Placements,
        depth: int,
        max_depth: int,
        call_counter: List[int],
        max_calls: int,
    ) -> bool:
        """
        Try to place *activity_index*. On conflict, recursively displace
        and re-place conflicting activities.

        Returns True if placement succeeded.
        """
        call_counter[0] += 1
        if call_counter[0] > max_calls:
            return False
        if depth > max_depth:
            return False

        act = self.activities[activity_index]

        # 1. Gather candidate slots with valid rooms
        candidates = self._find_valid_slots(act, placements)
        if candidates:
            # Place in the first conflict-free slot
            day, period, room_id = candidates[0]
            placements[activity_index] = (day, period, room_id)
            return True

        # 2. No conflict-free slot — try displacement
        # Evaluate all slots, find the one with fewest/lightest conflicts
        slot_conflicts = []  # type: List[Tuple[int, int, uuid.UUID, List[int]]]
        for day, period in self._all_slots:
            room_id = self._find_best_room(act, day, period, placements)
            if room_id is None:
                continue

            # Hard conflicts from constraint checker
            hard = self.checker.get_hard_conflicts(activity_index, day, period, room_id, placements)
            # Also check room double-booking manually
            room_conflicts = [
                idx for idx, (d, p, r) in placements.items()
                if d == day and p == period and r == room_id
            ]
            # Merge conflicts
            all_conflicts = list(set(hard) | set(room_conflicts))
            slot_conflicts.append((day, period, room_id, all_conflicts))

        # Sort by number of conflicts (fewest first)
        slot_conflicts.sort(key=lambda x: len(x[3]))

        for day, period, room_id, conflicts in slot_conflicts:
            if not conflicts:
                # Actually free — place directly
                placements[activity_index] = (day, period, room_id)
                return True

            # Try displacing each set of conflicts
            # Save current state of conflicting activities
            saved = {}  # type: Dict[int, Tuple[int, int, uuid.UUID]]
            for c_idx in conflicts:
                if c_idx in placements:
                    saved[c_idx] = placements[c_idx]

            # Place current activity, displace conflicts
            placements[activity_index] = (day, period, room_id)
            for c_idx in conflicts:
                if c_idx in placements:
                    del placements[c_idx]

            # Recursively re-place displaced activities
            all_replaced = True
            replaced = []  # type: List[int]
            for c_idx in conflicts:
                ok = self._recursive_place(
                    c_idx,
                    placements,
                    depth=depth + 1,
                    max_depth=max_depth,
                    call_counter=call_counter,
                    max_calls=max_calls,
                )
                if ok:
                    replaced.append(c_idx)
                else:
                    all_replaced = False
                    break

            if all_replaced:
                return True

            # Undo: remove current activity, restore displaced
            if activity_index in placements:
                del placements[activity_index]
            for c_idx in replaced:
                if c_idx in placements:
                    del placements[c_idx]
            for c_idx, val in saved.items():
                placements[c_idx] = val

        return False

    # ------------------------------------------------------------------
    # Valid slot finding
    # ------------------------------------------------------------------

    def _find_valid_slots(
        self, activity: Activity, placements: Placements
    ) -> List[Tuple[int, int, uuid.UUID]]:
        """
        Return (day, period, room_id) tuples where *activity* can be placed
        with no hard-constraint violations.

        Results are shuffled so repeated runs explore different orderings.
        """
        valid = []  # type: List[Tuple[int, int, uuid.UUID]]
        slots = list(self._all_slots)
        random.shuffle(slots)

        for day, period in slots:
            room_id = self._find_best_room(activity, day, period, placements)
            if room_id is None:
                continue

            violations = self.checker.check_placement(
                activity.index, day, period, room_id, placements
            )
            # Only consider hard violations (weight >= 100)
            hard_violations = [v for v in violations if v.weight >= 100]
            if not hard_violations:
                valid.append((day, period, room_id))

        return valid


# ======================================================================
# Strategy B — Extended recursive swapping + heavy optimisation
# ======================================================================

class StrategyB(BaseStrategy):
    """
    Same core as A but with 10× more improvement iterations
    and multi-swap optimisation.
    """

    name = "B"
    description = "Extended recursive swapping with heavy optimisation"

    IMPROVEMENT_ITERATIONS = 5000

    def generate(self) -> Placements:
        # Phase 1: initial placement via Strategy A's core
        inner = StrategyA(
            activities=self.activities,
            rooms=self.rooms,
            week_days=self.week_days,
            periods=self.periods,
            constraint_checker=self.checker,
            progress_callback=self.progress_callback,
        )
        placements = inner.generate()

        # Phase 2: heavy improvement
        placements = self._improvement_pass(
            placements, iterations=self.IMPROVEMENT_ITERATIONS
        )

        # Phase 3: multi-swap pass
        placements = self._multi_swap_pass(placements, iterations=1000)

        return placements

    def _multi_swap_pass(
        self,
        placements: Placements,
        iterations: int = 1000,
    ) -> Placements:
        """
        Try swapping 2-3 activities simultaneously.
        Accept if total score improves.
        """
        if len(placements) < 3:
            return placements

        best_score = self.checker.calculate_score(placements)
        placed_indices = list(placements.keys())

        for _i in range(iterations):
            count = random.choice([2, 3])
            if count > len(placed_indices):
                count = len(placed_indices)
            chosen = random.sample(placed_indices, count)

            # Save originals
            originals = {idx: placements[idx] for idx in chosen}

            # Rotate placements among chosen
            vals = [originals[idx] for idx in chosen]
            rotated = vals[1:] + vals[:1]
            for idx, val in zip(chosen, rotated):
                placements[idx] = val

            new_score = self.checker.calculate_score(placements)
            if new_score > best_score:
                best_score = new_score
            else:
                # Revert
                for idx, val in originals.items():
                    placements[idx] = val

        return placements


# ======================================================================
# Strategy C — Improvement only
# ======================================================================

class StrategyC(BaseStrategy):
    """
    Takes existing placements and runs improvement passes only.
    Never makes the score worse.
    """

    name = "C"
    description = "Improvement only on existing placements"

    IMPROVEMENT_ITERATIONS = 2000

    def __init__(self, **kwargs: Any) -> None:
        super().__init__(**kwargs)
        self._initial_placements = {}  # type: Placements

    def set_initial_placements(self, placements: Placements) -> None:
        self._initial_placements = dict(placements)

    def generate(self) -> Placements:
        placements = dict(self._initial_placements)
        if not placements:
            logger.warning("Strategy C: no initial placements provided, nothing to improve")
            return placements

        initial_score = self.checker.calculate_score(placements)
        logger.info("Strategy C starting score: %.1f", initial_score)

        placements = self._improvement_pass(
            placements, iterations=self.IMPROVEMENT_ITERATIONS
        )

        final_score = self.checker.calculate_score(placements)
        logger.info(
            "Strategy C finished: %.1f -> %.1f", initial_score, final_score
        )

        # Safety: if somehow worse, revert
        if final_score < initial_score:
            return dict(self._initial_placements)
        return placements


# ======================================================================
# Strategy D — A then C
# ======================================================================

class StrategyD(BaseStrategy):
    """Run Strategy A, then run Strategy C on the result."""

    name = "D"
    description = "A then C (recursive swap + improvement)"

    def generate(self) -> Placements:
        # Phase 1: A
        a = StrategyA(
            activities=self.activities,
            rooms=self.rooms,
            week_days=self.week_days,
            periods=self.periods,
            constraint_checker=self.checker,
            progress_callback=self.progress_callback,
        )
        placements = a.generate()

        # Phase 2: C on top of A's result
        c = StrategyC(
            activities=self.activities,
            rooms=self.rooms,
            week_days=self.week_days,
            periods=self.periods,
            constraint_checker=self.checker,
            progress_callback=self.progress_callback,
        )
        c.set_initial_placements(placements)
        placements = c.generate()

        return placements


# ======================================================================
# Strategy E — Best of multiple A, then intensive C
# ======================================================================

class StrategyE(BaseStrategy):
    """
    Run Strategy A multiple times, keep the best result,
    then run intensive improvement.
    """

    name = "E"
    description = "Best-of-N recursive swap + intensive improvement"

    NUM_ATTEMPTS = 3
    IMPROVEMENT_ITERATIONS = 5000

    def generate(self) -> Placements:
        best_placements = {}  # type: Placements
        best_score = -1.0

        for attempt in range(self.NUM_ATTEMPTS):
            a = StrategyA(
                activities=self.activities,
                rooms=self.rooms,
                week_days=self.week_days,
                periods=self.periods,
                constraint_checker=self.checker,
                progress_callback=self.progress_callback,
            )
            placements = a.generate()
            score = self.checker.calculate_score(placements)

            logger.info(
                "Strategy E attempt %d/%d score: %.1f",
                attempt + 1,
                self.NUM_ATTEMPTS,
                score,
            )

            if score > best_score:
                best_score = score
                best_placements = dict(placements)

            # Early exit if perfect
            if score >= 100.0:
                break

        # Intensive improvement on best
        c = StrategyC(
            activities=self.activities,
            rooms=self.rooms,
            week_days=self.week_days,
            periods=self.periods,
            constraint_checker=self.checker,
            progress_callback=self.progress_callback,
        )
        c.IMPROVEMENT_ITERATIONS = self.IMPROVEMENT_ITERATIONS
        c.set_initial_placements(best_placements)
        best_placements = c.generate()

        return best_placements
