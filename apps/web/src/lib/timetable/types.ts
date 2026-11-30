// Shared timetable types (client + solver).

/** A lesson pinned to an exact time. */
export interface FixedSlot {
  day: number;
  period: number;
  /** length of the lesson pinned here (missing in data saved before mixed lengths existed) */
  duration?: number;
}

export interface Activity {
  id: string;
  subjectId: string;
  classIds: string[];
  teacherIds: string[];
  /** a specific room … */
  roomId: string | null;
  /** … or any free room of this type (used when roomId is empty) */
  roomType: string | null;
  /**
   * Length of every weekly lesson, in periods, longest first:
   * [1, 1, 1] = three single lessons, [2, 2, 2, 1] = three double lessons and one single.
   */
  durations: number[];
  fixedSlots: FixedSlot[];
  note: string | null;
}

/** One placed lesson. `period` is the index of the first lesson period. */
export interface Lesson {
  id: string;
  activityId: string;
  subjectId: string;
  classIds: string[];
  teacherIds: string[];
  roomId: string | null;
  day: number;
  period: number;
  duration: number;
  /** Fixed by the activity definition or locked by hand: the generator never moves it. */
  locked?: boolean;
}

export type TargetType = 'teacher' | 'class' | 'room';

export interface Availability {
  targetType: TargetType;
  targetId: string;
  /** "day-period" keys that are NOT available */
  slots: string[];
}

/** Personal limits of one teacher or class. 0 = no limit. */
export interface Limits {
  targetType: 'teacher' | 'class';
  targetId: string;
  maxPerDay: number;
  /** teachers only: at most this many working days per week */
  maxDays: number;
}

/** General rules that apply to the whole school. */
export interface SolverSettings {
  /** hard: no class has more lessons than this in one day (0 = no limit) */
  classMaxPerDay: number;
  /** hard: no teacher has more lessons than this in one day (0 = no limit) */
  teacherMaxPerDay: number;
  /** lessons of the same activity go on different days */
  spread: 'off' | 'soft' | 'hard';
  /** 0 = ignore … 3 = very important */
  classGapWeight: number;
  teacherGapWeight: number;
  /** how strongly lessons are pulled towards the start of the day */
  earlyWeight: number;
}

export const DEFAULT_SOLVER: SolverSettings = {
  classMaxPerDay: 0,
  teacherMaxPerDay: 0,
  spread: 'soft',
  classGapWeight: 3,
  teacherGapWeight: 2,
  earlyWeight: 1,
};

export interface RoomInfo {
  id: string;
  type: string;
}

export interface Blocker {
  targetType: TargetType | 'limit' | 'roomType';
  targetId: string;
  /** in how many of the allowed times this resource is in the way */
  busy: number;
}

export interface UnplacedLesson {
  activityId: string;
  /** length of the lesson that did not fit */
  duration: number;
  reason: 'noAllowedTime' | 'noFreeSlot';
  /** number of times at which the lesson would be allowed */
  slots: number;
  blockers: Blocker[];
}

export interface SolverInput {
  activities: Activity[];
  days: number;
  periods: number;
  /** Block id per period. A double lesson may not cross a block border (e.g. lunch). */
  blocks?: number[];
  availability: Availability[];
  rooms?: RoomInfo[];
  limits?: Limits[];
  settings?: Partial<SolverSettings>;
  /** Lessons to keep exactly where they are (hand-locked lessons). */
  keep?: Lesson[];
}

export interface SolverProgress {
  placed: number;
  total: number;
  iterations: number;
  phase: 'placing' | 'improving';
}

export interface SolverResult {
  lessons: Lesson[];
  unplaced: UnplacedLesson[];
  total: number;
  iterations: number;
  /** 0–100: share of lessons placed */
  score: number;
  classGaps: number;
  teacherGaps: number;
  elapsedMs: number;
}

export interface Conflict {
  /** double = two lessons at once; unavailable = lesson in a blocked time; limit = too many lessons in a day */
  kind: 'double' | 'unavailable' | 'limit';
  targetType: TargetType;
  targetId: string;
  day: number;
  period: number;
  lessonIds: string[];
}
