// JetSchedule timetable solver.
//
// Approach (the same family as FET's "recursive swapping"):
//   1. Every activity is expanded into its weekly lessons ("tasks").
//   2. Tasks are placed hardest-first. For a task, every allowed start time is
//      scored; if the best time is occupied, the occupants are evicted and put
//      back on the queue. A tabu-style penalty stops the same move repeating.
//   3. When everything is placed, moves and swaps reduce gaps.
//
// Hard rules: a class, a teacher and a room can be in one place at a time;
// "not available" times; multi-period lessons stay inside one block of the day;
// fixed and locked lessons never move; lessons-per-day limits; a teacher's
// maximum number of working days; (optionally) one lesson of an activity per day.
// Soft rules: gaps for classes and teachers, early start, spreading over days.
//
// Pure TypeScript with no DOM or Node dependencies, so it runs in the browser.

import {
  DEFAULT_SOLVER,
  type Activity, type Availability, type Blocker, type Conflict, type Lesson, type Limits, type SolverInput,
  type SolverProgress, type SolverResult, type SolverSettings, type TargetType, type UnplacedLesson,
} from './types';
import { fixedLessons } from './activity';

interface Task {
  idx: number;
  activity: Activity;
  /** classes + teachers + the fixed room, as resource indexes */
  res: number[];
  classRes: number[];
  teacherRes: number[];
  /** candidate rooms when the activity asks for "any room of a type" */
  roomCands: number[];
  room: number; // chosen candidate room, -1 = none
  duration: number;
  fixed: boolean;
  domain: number[]; // allowed start slots (day * P + period)
  domainSet: Set<number>;
  slot: number; // -1 = not placed
  lessonId: string;
}

export interface SolveOptions {
  timeLimitMs?: number;
  improveMs?: number;
  onProgress?: (p: SolverProgress) => void;
  /** Return true to stop early; the best timetable found so far is returned. */
  shouldStop?: () => boolean;
  seed?: number;
  /**
   * How many times the search may start again, from a different starting point,
   * when a run leaves lessons unplaced (default 6). All runs share the time limit.
   */
  attempts?: number;
}

interface RunOptions extends SolveOptions {
  /** skip the improvement phase when lessons are left over — the caller is going to try again */
  quickFail?: boolean;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const pause = () => new Promise<void>((r) => setTimeout(r, 0));

/** "t:ID" / "c:ID" / "r:ID" → set of blocked slots (day * P + period). */
export function blockedSlots(availability: Availability[], D: number, P: number): Map<string, Set<number>> {
  const map = new Map<string, Set<number>>();
  for (const a of availability) {
    const key = `${a.targetType[0]}:${a.targetId}`;
    const set = map.get(key) ?? new Set<number>();
    for (const s of a.slots) {
      const [d, p] = s.split('-').map(Number);
      if (d < D && p < P) set.add(d * P + p);
    }
    map.set(key, set);
  }
  return map;
}

/** Room ids an activity may use: its own room, or every room of the requested type. */
export function roomChoices(act: Activity, rooms: { id: string; type: string }[]): { fixed: string | null; candidates: string[] } {
  if (act.roomId) return { fixed: act.roomId, candidates: [] };
  if (act.roomType) return { fixed: null, candidates: rooms.filter((r) => r.type === act.roomType).map((r) => r.id) };
  return { fixed: null, candidates: [] };
}

/** Start times at which a lesson of the activity that lasts `length` periods may begin (ignoring other lessons). */
export function allowedStarts(
  act: Activity, length: number, D: number, P: number, blocks: number[], blocked: Map<string, Set<number>>
): number[] {
  const keys = [
    ...act.classIds.map((id) => `c:${id}`),
    ...act.teacherIds.map((id) => `t:${id}`),
    ...(act.roomId ? [`r:${act.roomId}`] : []),
  ];
  const sets = keys.map((k) => blocked.get(k)).filter((s): s is Set<number> => !!s);
  const duration = Math.max(1, length);
  const out: number[] = [];
  for (let d = 0; d < D; d++) {
    for (let p = 0; p + duration <= P; p++) {
      if (blocks[p] !== blocks[p + duration - 1]) continue;
      let ok = true;
      for (let k = 0; ok && k < duration; k++) {
        for (const set of sets) {
          if (set.has(d * P + p + k)) {
            ok = false;
            break;
          }
        }
      }
      if (ok) out.push(d * P + p);
    }
  }
  return out;
}

/**
 * Builds a timetable.
 *
 * One run of the search can end with a few lessons left over even though a
 * complete timetable exists (it depends on the random starting point). So a
 * run that does not place everything is repeated with another starting point —
 * up to `attempts` times, inside the time limit — and the best run is returned.
 */
export async function solve(input: SolverInput, options: SolveOptions = {}): Promise<SolverResult> {
  const started = now();
  const timeLimit = options.timeLimitMs ?? 20000;
  const attempts = Math.max(1, Math.round(options.attempts ?? 6));
  let seed = (options.seed ?? (Date.now() & 0xffffffff)) >>> 0;
  let best: SolverResult | null = null;
  let bestRun = { seed, limit: timeLimit };
  let iterations = 0;

  for (let n = 0; n < attempts; n++) {
    const left = timeLimit - (now() - started);
    if (n > 0 && (left < 300 || options.shouldStop?.())) break;
    const limit = Math.max(300, left);
    const run = await solveOnce(input, { ...options, seed, timeLimitMs: limit, quickFail: attempts > 1 });
    iterations += run.iterations;
    if (!best || run.unplaced.length < best.unplaced.length) {
      best = run;
      bestRun = { seed, limit };
    }
    if (best.unplaced.length === 0) break;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  }

  // No run placed everything: the best one is repeated (same starting point, so the
  // same placement) and this time its gaps are reduced as well.
  if (best!.unplaced.length > 0 && attempts > 1 && !options.shouldStop?.()) {
    const again = await solveOnce(input, { ...options, seed: bestRun.seed, timeLimitMs: bestRun.limit });
    iterations += again.iterations;
    if (again.unplaced.length <= best!.unplaced.length) best = again;
  }
  return { ...best!, iterations, elapsedMs: Math.round(now() - started) };
}

async function solveOnce(input: SolverInput, options: RunOptions): Promise<SolverResult> {
  const started = now();
  const { days: D, periods: P } = input;
  const S = D * P;
  const timeLimit = options.timeLimitMs ?? 20000;
  const improveBudget = options.improveMs ?? 1500;
  const rand = mulberry32(options.seed ?? (Date.now() & 0xffffffff));
  const blocks = input.blocks && input.blocks.length === P ? input.blocks : new Array<number>(P).fill(0);
  const settings: SolverSettings = { ...DEFAULT_SOLVER, ...(input.settings ?? {}) };
  const rooms = input.rooms ?? [];
  const W_CLASS_GAP = [0, 4, 8, 12][settings.classGapWeight] ?? 12;
  const W_TEACHER_GAP = [0, 2, 4, 8][settings.teacherGapWeight] ?? 4;
  const W_EARLY = [0, 1.5, 3, 5][settings.earlyWeight] ?? 1.5;
  const W_SPREAD = settings.spread === 'off' ? 0 : 60;

  // ── Resources ──
  const resKeys: string[] = [];
  const resIndex = new Map<string, number>();
  const resOf = (key: string) => {
    let i = resIndex.get(key);
    if (i === undefined) {
      i = resKeys.length;
      resIndex.set(key, i);
      resKeys.push(key);
    }
    return i;
  };
  const blocked = blockedSlots(input.availability, D, P);

  // ── Tasks ──
  const tasks: Task[] = [];
  const unplaced: UnplacedLesson[] = [];
  const keepByActivity = new Map<string, Lesson[]>();
  for (const l of input.keep ?? []) {
    const list = keepByActivity.get(l.activityId) ?? [];
    list.push(l);
    keepByActivity.set(l.activityId, list);
  }
  const byActivity = new Map<string, Task[]>();

  for (const act of input.activities) {
    const classRes = act.classIds.map((id) => resOf(`c:${id}`));
    const teacherRes = act.teacherIds.map((id) => resOf(`t:${id}`));
    const res = [...classRes, ...teacherRes];
    const choice = roomChoices(act, rooms);
    if (choice.fixed) res.push(resOf(`r:${choice.fixed}`));
    const roomCands = choice.candidates.map((id) => resOf(`r:${id}`));
    const lengths = act.durations.map((d) => Math.max(1, Math.min(d, P)));
    const domains = new Map<number, { allowed: number[]; set: Set<number> }>();
    const domainOf = (duration: number) => {
      let dom = domains.get(duration);
      if (!dom) {
        const allowed = allowedStarts(act, duration, D, P, blocks, blocked);
        dom = { allowed, set: new Set(allowed) };
        domains.set(duration, dom);
      }
      return dom;
    };

    // Pinned lessons: the hand-locked ones first, then the activity's fixed
    // times that no kept lesson already covers. Each pin goes to a lesson of its own length.
    const pins: ({ day: number; period: number; roomId?: string | null } | undefined)[] = lengths.map(() => undefined);
    const freeIndex = (duration: number) => lengths.findIndex((d, i) => d === Math.max(1, Math.min(duration, P)) && !pins[i]);
    const kept: Lesson[] = [];
    for (const k of keepByActivity.get(act.id) ?? []) {
      const i = freeIndex(k.duration);
      if (i === -1) continue;
      pins[i] = { day: k.day, period: k.period, roomId: k.roomId };
      kept.push(k);
    }
    for (const f of fixedLessons(act)) {
      if (kept.some((k) => k.day === f.day && k.period === f.period)) continue;
      const i = freeIndex(f.duration);
      if (i !== -1) pins[i] = { day: f.day, period: f.period };
    }

    const list: Task[] = [];
    lengths.forEach((duration, n) => {
      const dom = domainOf(duration);
      const task: Task = {
        idx: tasks.length, activity: act, res, classRes, teacherRes, roomCands, room: -1, duration,
        fixed: false, domain: dom.allowed, domainSet: dom.set, slot: -1, lessonId: `${act.id}:${n}`,
      };
      const pin = pins[n];
      if (pin && pin.day < D && pin.period + duration <= P) {
        task.fixed = true;
        task.domain = [pin.day * P + pin.period];
        task.domainSet = new Set(task.domain);
        // a kept lesson also keeps the room it had
        const keptRoom = pin.roomId ? resIndex.get(`r:${pin.roomId}`) : undefined;
        if (keptRoom !== undefined && roomCands.includes(keptRoom)) task.roomCands = [keptRoom];
      }
      tasks.push(task);
      list.push(task);
    });
    byActivity.set(act.id, list);
  }

  const R = resKeys.length;
  const total = tasks.length;
  const occ = new Int32Array(R * S).fill(-1); // occ[r * S + slot] = task index
  const load = new Int16Array(R * D); // lesson periods of resource r on day d

  // ── Limits ──
  const limitDay = new Int16Array(R);
  const maxDays = new Int16Array(R);
  for (let r = 0; r < R; r++) {
    if (resKeys[r][0] === 'c') limitDay[r] = settings.classMaxPerDay;
    else if (resKeys[r][0] === 't') limitDay[r] = settings.teacherMaxPerDay;
  }
  for (const l of input.limits ?? []) {
    const r = resIndex.get(`${l.targetType[0]}:${l.targetId}`);
    if (r === undefined) continue;
    if (l.maxPerDay > 0) limitDay[r] = l.maxPerDay;
    if (l.targetType === 'teacher' && l.maxDays > 0) maxDays[r] = l.maxDays;
  }
  const roomBlocked = (r: number, slot: number, duration: number) => {
    const set = blocked.get(resKeys[r]);
    if (!set) return false;
    for (let k = 0; k < duration; k++) if (set.has(slot + k)) return true;
    return false;
  };

  const place = (t: Task, slot: number, room: number) => {
    t.slot = slot;
    t.room = room;
    const day = Math.floor(slot / P);
    for (const r of t.res) {
      for (let k = 0; k < t.duration; k++) occ[r * S + slot + k] = t.idx;
      load[r * D + day] += t.duration;
    }
    if (room !== -1) for (let k = 0; k < t.duration; k++) occ[room * S + slot + k] = t.idx;
  };
  const remove = (t: Task) => {
    const day = Math.floor(t.slot / P);
    for (const r of t.res) {
      for (let k = 0; k < t.duration; k++) occ[r * S + t.slot + k] = -1;
      load[r * D + day] -= t.duration;
    }
    if (t.room !== -1) for (let k = 0; k < t.duration; k++) occ[t.room * S + t.slot + k] = -1;
    t.slot = -1;
    t.room = -1;
  };

  const spreadHard = settings.spread === 'hard';
  const conf = new Set<number>();
  let limitHit = false; // set by evaluate(): a per-day / working-days limit was in the way

  /**
   * Who has to leave so that t can start at `slot`? Fills `conf`.
   * Returns the room to use (-1 = none), or -2 when the slot is impossible
   * (it would need a fixed lesson to move). t itself must not be placed.
   */
  const evaluate = (t: Task, slot: number): number => {
    conf.clear();
    limitHit = false;
    const day = Math.floor(slot / P);
    const base = day * P;

    for (const r of t.res) {
      for (let k = 0; k < t.duration; k++) {
        const o = occ[r * S + slot + k];
        if (o === -1) continue;
        if (tasks[o].fixed) return -2;
        conf.add(o);
      }
    }

    let room = -1;
    if (t.roomCands.length > 0) {
      let bestW = Infinity;
      let bestOcc: number[] = [];
      const offset = Math.floor(rand() * t.roomCands.length);
      for (let i = 0; i < t.roomCands.length; i++) {
        const cand = t.roomCands[(i + offset) % t.roomCands.length];
        if (roomBlocked(cand, slot, t.duration)) continue;
        let w = 0;
        let ok = true;
        const list: number[] = [];
        for (let k = 0; k < t.duration; k++) {
          const o = occ[cand * S + slot + k];
          if (o === -1) continue;
          if (tasks[o].fixed) {
            ok = false;
            break;
          }
          if (!conf.has(o)) w++;
          list.push(o);
        }
        if (ok && w < bestW) {
          bestW = w;
          room = cand;
          bestOcc = list;
          if (w === 0) break;
        }
      }
      if (room === -1) return -2;
      for (const o of bestOcc) conf.add(o);
    }

    const siblings = byActivity.get(t.activity.id)!;
    if (spreadHard && siblings.length <= D) {
      for (const o of siblings) {
        if (o === t || o.slot === -1 || Math.floor(o.slot / P) !== day) continue;
        if (o.fixed) return -2;
        conf.add(o.idx);
      }
    }

    for (let i = 0; i < t.res.length; i++) {
      const r = t.res[i];
      const lim = limitDay[r];
      if (lim > 0) {
        if (t.duration > lim) return -2;
        let cur = load[r * D + day];
        for (const c of conf) {
          const ct = tasks[c];
          if (Math.floor(ct.slot / P) === day && ct.res.includes(r)) cur -= ct.duration;
        }
        if (cur + t.duration > lim) {
          limitHit = true;
          const start = Math.floor(rand() * P);
          for (let q = 0; q < P && cur + t.duration > lim; q++) {
            const o = occ[r * S + base + ((q + start) % P)];
            if (o === -1 || conf.has(o) || tasks[o].fixed) continue;
            conf.add(o);
            cur -= tasks[o].duration;
          }
          if (cur + t.duration > lim) return -2;
        }
      }
      const md = maxDays[r];
      if (md > 0) {
        let here = load[r * D + day];
        for (const c of conf) {
          const ct = tasks[c];
          if (Math.floor(ct.slot / P) === day && ct.res.includes(r)) here -= ct.duration;
        }
        if (here <= 0) {
          let used = 0;
          let lightest = -1;
          for (let d = 0; d < D; d++) {
            if (d === day || load[r * D + d] === 0) continue;
            used++;
            if (lightest === -1 || load[r * D + d] < load[r * D + lightest]) lightest = d;
          }
          if (used >= md) {
            // a new working day: the lightest other day has to be emptied
            limitHit = true;
            for (let q = 0; q < P; q++) {
              const o = occ[r * S + lightest * P + q];
              if (o === -1) continue;
              if (tasks[o].fixed) return -2;
              conf.add(o);
            }
          }
        }
      }
    }
    return room;
  };

  // ── Soft cost of putting task t at slot ──
  const softCost = (t: Task, slot: number): number => {
    const day = Math.floor(slot / P);
    const p = slot - day * P;
    let cost = p * W_EARLY;

    if (W_SPREAD > 0) {
      for (const o of byActivity.get(t.activity.id)!) {
        if (o !== t && o.slot !== -1 && Math.floor(o.slot / P) === day) cost += W_SPREAD;
      }
    }

    const base = day * P;
    const gapCost = (r: number, weight: number, subjectCheck: boolean) => {
      let before = -1;
      let after = -1;
      let busy = 0;
      for (let q = 0; q < P; q++) {
        const o = occ[r * S + base + q];
        if (o === -1 || o === t.idx) continue;
        busy++;
        if (q < p) before = q;
        else if (q >= p + t.duration && after === -1) after = q;
        if (subjectCheck && tasks[o].activity.subjectId === t.activity.subjectId && tasks[o].activity.id !== t.activity.id) cost += 15;
      }
      if (busy === 0) return;
      const gapBefore = before === -1 ? 0 : p - before - 1;
      const gapAfter = after === -1 ? 0 : after - (p + t.duration);
      cost += weight * (gapBefore + gapAfter) + busy * 0.5;
    };
    for (const r of t.classRes) gapCost(r, W_CLASS_GAP, true);
    for (const r of t.teacherRes) {
      gapCost(r, W_TEACHER_GAP, false);
      // opening a new working day for a teacher costs a little
      if (W_TEACHER_GAP > 0 && load[r * D + day] - (t.slot !== -1 && Math.floor(t.slot / P) === day ? t.duration : 0) === 0) cost += 3;
    }
    return cost;
  };

  // ── Phase 1: place with eviction ──
  const difficulty = (t: Task) =>
    (t.fixed ? -1e6 : 0) + t.domain.length - t.duration * 8 - (t.res.length + (t.roomCands.length ? 1 : 0)) * 3 - t.activity.durations.length * 0.5;
  const order = [...tasks].sort((a, b) => difficulty(a) - difficulty(b));

  const queue: Task[] = [];
  const noTime = new Set<number>();
  for (const t of order) {
    if (t.domain.length === 0) noTime.add(t.idx);
    else queue.push(t);
  }

  const tabu = new Map<number, number>(); // task.idx * S + slot → times used
  let iterations = 0;
  let best: Int32Array | null = null;
  let bestRooms: Int32Array | null = null;
  let bestPlaced = -1;
  let placedCount = 0;
  let lastYield = now();
  let stopped = false;
  let lastImproved = 0;
  // When the search stops making progress, the lesson at the head of the queue is
  // set aside so the rest of the timetable can still be built. Over-booked
  // teachers or rooms therefore cost a few unplaced lessons, not the whole run.
  const parkLimit = 20000 + total * 30;
  const maxParked = Math.max(20, Math.ceil(total * 0.15));
  let parked = 0;

  const snapshot = () => {
    if (placedCount > bestPlaced) {
      lastImproved = iterations;
      bestPlaced = placedCount;
      best = Int32Array.from(tasks, (t) => t.slot);
      bestRooms = Int32Array.from(tasks, (t) => t.room);
    }
  };

  while (queue.length > 0) {
    const t = queue.shift()!;
    iterations++;

    if (iterations - lastImproved > parkLimit) {
      lastImproved = iterations;
      if (++parked > maxParked) {
        stopped = true;
        break;
      }
      continue; // t stays unplaced for now; the final fill below retries it
    }

    let bestSlot = -1;
    let bestRoom = -1;
    let bestScore = Infinity;
    let bestConf: number[] = [];
    for (const slot of t.domain) {
      const room = evaluate(t, slot);
      if (room === -2) continue;
      let weight = 0;
      // evicting long / heavily shared lessons is expensive
      for (const c of conf) weight += 1 + tasks[c].duration * 0.5 + tasks[c].res.length * 0.25;
      const used = tabu.get(t.idx * S + slot) ?? 0;
      const score = weight * 1000 + used * 400 + softCost(t, slot) + rand() * (conf.size > 0 ? 300 : 2);
      if (score < bestScore) {
        bestScore = score;
        bestSlot = slot;
        bestRoom = room;
        bestConf = [...conf];
      }
    }

    if (bestSlot !== -1) {
      for (const c of bestConf) {
        remove(tasks[c]);
        placedCount--;
        queue.unshift(tasks[c]);
      }
      place(t, bestSlot, bestRoom);
      placedCount++;
      tabu.set(t.idx * S + bestSlot, (tabu.get(t.idx * S + bestSlot) ?? 0) + 1);
      if (bestConf.length === 0) snapshot();
    }
    // else: every allowed time is held by a fixed lesson; stays unplaced

    if ((iterations & 63) === 0) {
      const tNow = now();
      if (tNow - started > timeLimit || options.shouldStop?.()) {
        stopped = true;
        break;
      }
      if (tNow - lastYield > 40) {
        options.onProgress?.({ placed: placedCount, total, iterations, phase: 'placing' });
        await pause();
        lastYield = now();
      }
    }
  }
  snapshot();

  // If we ran out of time mid-eviction, go back to the best state seen.
  if (stopped && best && bestRooms) {
    occ.fill(-1);
    load.fill(0);
    for (const t of tasks) {
      t.slot = -1;
      t.room = -1;
    }
    const slots: Int32Array = best;
    const roomsAt: Int32Array = bestRooms;
    for (const t of tasks) if (slots[t.idx] !== -1) place(t, slots[t.idx], roomsAt[t.idx]);
  }
  // Last chance for leftovers: free times only, nobody is evicted.
  for (const t of tasks) {
    if (t.slot !== -1 || t.domain.length === 0) continue;
    let pick = -1;
    let pickRoom = -1;
    let pickCost = Infinity;
    for (const slot of t.domain) {
      const room = evaluate(t, slot);
      if (room === -2 || conf.size > 0) continue;
      const c = softCost(t, slot);
      if (c < pickCost) {
        pickCost = c;
        pick = slot;
        pickRoom = room;
      }
    }
    if (pick !== -1) place(t, pick, pickRoom);
  }

  // ── Phase 2: simulated annealing on the exact gap count (never breaks a hard rule) ──
  // A move or a swap is always accepted when it makes the timetable better, and
  // sometimes when it makes it slightly worse, so the search can climb out of
  // dead ends; the best timetable seen is the one that is kept.
  const offMask = new Map<number, Set<number>>();
  for (let r = 0; r < R; r++) {
    const set = blocked.get(resKeys[r]);
    if (set && resKeys[r][0] !== 'r') offMask.set(r, set);
  }
  /** weighted gaps of one class / teacher on one day (a blocked period is not a gap) */
  const dayCost = (r: number, day: number): number => {
    const w = resKeys[r][0] === 'c' ? W_CLASS_GAP : W_TEACHER_GAP;
    if (w === 0) return 0;
    const base = r * S + day * P;
    let first = -1;
    let last = -1;
    for (let q = 0; q < P; q++) {
      if (occ[base + q] !== -1) {
        if (first === -1) first = q;
        last = q;
      }
    }
    if (first === -1) return 0;
    const off = offMask.get(r);
    let gaps = 0;
    for (let q = first + 1; q < last; q++) if (occ[base + q] === -1 && !off?.has(day * P + q)) gaps++;
    // a small price for every day a teacher has to come in
    return w * gaps + (resKeys[r][0] === 't' && W_TEACHER_GAP > 0 ? 1.5 : 0);
  };
  /** everything about one placed task that the search tries to minimise */
  const taskCost = (t: Task): number => {
    const day = Math.floor(t.slot / P);
    let cost = (t.slot - day * P) * W_EARLY;
    if (W_SPREAD > 0) {
      for (const o of byActivity.get(t.activity.id)!) {
        if (o !== t && o.slot !== -1 && Math.floor(o.slot / P) === day) cost += W_SPREAD;
      }
    }
    return cost;
  };
  const touched = (t: Task, slotA: number, slotB: number): number => {
    // cost of both days of every class/teacher of t (before or after a move between slotA and slotB)
    const dA = Math.floor(slotA / P);
    const dB = Math.floor(slotB / P);
    let cost = 0;
    for (const r of t.classRes) cost += dayCost(r, dA) + (dB !== dA ? dayCost(r, dB) : 0);
    for (const r of t.teacherRes) cost += dayCost(r, dA) + (dB !== dA ? dayCost(r, dB) : 0);
    return cost;
  };

  const movable = tasks.filter((t) => t.slot !== -1 && !t.fixed);
  const placedNow = tasks.reduce((n, t) => n + (t.slot !== -1 ? 1 : 0), 0);
  const improveMs = options.quickFail && placedNow < total ? 0 : improveBudget;
  const improveStart = now();
  const improveUntil = improveStart + improveMs;
  let improveIter = 0;
  let energy = 0; // running change of the total cost since the start of this phase
  let bestEnergy = 0;
  let bestSlots: Int32Array | null = null;
  let bestRoomsSA: Int32Array | null = null;
  const T0 = 6;
  const T1 = 0.15;
  let temperature = T0;
  const accept = (delta: number) => delta <= 0 || rand() < Math.exp(-delta / temperature);
  const remember = () => {
    if (energy < bestEnergy - 1e-9) {
      bestEnergy = energy;
      bestSlots = Int32Array.from(tasks, (t) => t.slot);
      bestRoomsSA = Int32Array.from(tasks, (t) => t.room);
    }
  };

  while (movable.length > 0 && now() < improveUntil && !options.shouldStop?.()) {
    temperature = T0 * Math.pow(T1 / T0, Math.min(1, (now() - improveStart) / Math.max(1, improveMs)));
    for (let k = 0; k < 300; k++) {
      improveIter++;
      const a = movable[Math.floor(rand() * movable.length)];
      const oldSlot = a.slot;
      const oldRoom = a.room;

      // swap with another lesson that shares a class or a teacher with it
      const shared = a.classRes.length + a.teacherRes.length;
      if (shared > 0 && rand() < 0.5) {
        const pick = Math.floor(rand() * shared);
        const r = pick < a.classRes.length ? a.classRes[pick] : a.teacherRes[pick - a.classRes.length];
        const o = occ[r * S + Math.floor(rand() * S)];
        const b = o === -1 ? null : tasks[o];
        if (b && b !== a && !b.fixed && b.duration === a.duration && b.slot !== oldSlot && a.domainSet.has(b.slot) && b.domainSet.has(oldSlot)) {
          const bSlot = b.slot;
          const bRoom = b.room;
          const before = taskCost(a) + taskCost(b) + touched(a, oldSlot, bSlot) + touched(b, oldSlot, bSlot);
          remove(a);
          remove(b);
          let done = false;
          const roomA = evaluate(a, bSlot);
          if (roomA !== -2 && conf.size === 0) {
            place(a, bSlot, roomA);
            const roomB = evaluate(b, oldSlot);
            if (roomB !== -2 && conf.size === 0) {
              place(b, oldSlot, roomB);
              const delta = taskCost(a) + taskCost(b) + touched(a, oldSlot, bSlot) + touched(b, oldSlot, bSlot) - before;
              if (accept(delta)) {
                energy += delta;
                done = true;
                remember();
              } else remove(b);
            }
            if (!done) remove(a);
          }
          if (!done) {
            place(a, oldSlot, oldRoom);
            place(b, bSlot, bRoom);
          }
          continue;
        }
      }

      // move to another free time
      const target = a.domain[Math.floor(rand() * a.domain.length)];
      if (target === oldSlot) continue;
      const before = taskCost(a) + touched(a, oldSlot, target);
      remove(a);
      const room = evaluate(a, target);
      if (room === -2 || conf.size > 0) {
        place(a, oldSlot, oldRoom);
        continue;
      }
      place(a, target, room);
      const delta = taskCost(a) + touched(a, oldSlot, target) - before;
      if (accept(delta)) {
        energy += delta;
        remember();
      } else {
        remove(a);
        place(a, oldSlot, oldRoom);
      }
    }
    options.onProgress?.({ placed: placedNow, total, iterations: iterations + improveIter, phase: 'improving' });
    await pause();
  }
  // keep the best timetable the search passed through
  if (bestSlots && bestRoomsSA && energy > bestEnergy + 1e-9) {
    occ.fill(-1);
    load.fill(0);
    const slotsB: Int32Array = bestSlots;
    const roomsB: Int32Array = bestRoomsSA;
    for (const t of tasks) {
      t.slot = -1;
      t.room = -1;
    }
    for (const t of tasks) if (slotsB[t.idx] !== -1) place(t, slotsB[t.idx], roomsB[t.idx]);
  }

  // ── Why did the leftovers not fit? ──
  const typeOf = (key: string): TargetType => (key[0] === 'c' ? 'class' : key[0] === 't' ? 'teacher' : 'room');
  for (const t of tasks) {
    if (t.slot !== -1) continue;
    if (noTime.has(t.idx)) {
      unplaced.push({ activityId: t.activity.id, duration: t.duration, reason: 'noAllowedTime', slots: 0, blockers: [] });
      continue;
    }
    const counts = new Map<string, number>();
    const bump = (key: string) => counts.set(key, (counts.get(key) ?? 0) + 1);
    for (const slot of t.domain) {
      for (const r of t.res) {
        for (let k = 0; k < t.duration; k++) {
          if (occ[r * S + slot + k] !== -1) {
            bump(resKeys[r]);
            break;
          }
        }
      }
      if (t.roomCands.length > 0) {
        const free = t.roomCands.some((cand) => {
          if (roomBlocked(cand, slot, t.duration)) return false;
          for (let k = 0; k < t.duration; k++) if (occ[cand * S + slot + k] !== -1) return false;
          return true;
        });
        if (!free) bump(`y:${t.activity.roomType ?? ''}`);
      }
      evaluate(t, slot);
      if (limitHit) bump('l:');
    }
    const blockers: Blocker[] = [...counts]
      .map(([key, busy]) => ({
        targetType: key[0] === 'l' ? ('limit' as const) : key[0] === 'y' ? ('roomType' as const) : typeOf(key),
        targetId: key.slice(2),
        busy,
      }))
      .sort((x, y) => y.busy - x.busy);
    unplaced.push({ activityId: t.activity.id, duration: t.duration, reason: 'noFreeSlot', slots: t.domain.length, blockers });
  }

  // ── Result ──
  const lessons: Lesson[] = [];
  for (const t of tasks) {
    if (t.slot === -1) continue;
    const day = Math.floor(t.slot / P);
    lessons.push({
      id: t.lessonId,
      activityId: t.activity.id,
      subjectId: t.activity.subjectId,
      classIds: t.activity.classIds,
      teacherIds: t.activity.teacherIds,
      roomId: t.room !== -1 ? resKeys[t.room].slice(2) : t.activity.roomId,
      day,
      period: t.slot - day * P,
      duration: t.duration,
      ...(t.fixed ? { locked: true } : {}),
    });
  }
  const gaps = countGaps(lessons, D, P, input.availability);
  return {
    lessons,
    unplaced,
    total,
    iterations: iterations + improveIter,
    score: total === 0 ? 0 : Math.round((lessons.length / total) * 1000) / 10,
    classGaps: gaps.classGaps,
    teacherGaps: gaps.teacherGaps,
    elapsedMs: Math.round(now() - started),
  };
}

/** Free periods squeezed between two lessons on the same day. */
export function countGaps(lessons: Lesson[], D: number, P: number, availability: Availability[] = []) {
  const grid = new Map<string, Uint8Array>();
  const off = blockedSlots(availability, D, P);
  const mark = (key: string, l: Lesson) => {
    let g = grid.get(key);
    if (!g) grid.set(key, (g = new Uint8Array(D * P)));
    for (let k = 0; k < l.duration; k++) if (l.day < D && l.period + k < P) g[l.day * P + l.period + k] = 1;
  };
  for (const l of lessons) {
    for (const c of l.classIds) mark(`c:${c}`, l);
    for (const t of l.teacherIds) mark(`t:${t}`, l);
  }
  let classGaps = 0;
  let teacherGaps = 0;
  const perTarget = new Map<string, number>();
  for (const [key, g] of grid) {
    const blockedSet = off.get(key);
    let mine = 0;
    for (let d = 0; d < D; d++) {
      let first = -1;
      let last = -1;
      for (let p = 0; p < P; p++) {
        if (g[d * P + p]) {
          if (first === -1) first = p;
          last = p;
        }
      }
      if (first === -1) continue;
      // a blocked period (lunch, for example) is not a gap
      for (let p = first; p <= last; p++) if (!g[d * P + p] && !blockedSet?.has(d * P + p)) mine++;
    }
    perTarget.set(key, mine);
    if (key[0] === 'c') classGaps += mine;
    else teacherGaps += mine;
  }
  return { classGaps, teacherGaps, perTarget };
}

/** Hard-rule violations in a timetable (used after manual edits). */
export function findConflicts(
  lessons: Lesson[],
  availability: Availability[],
  rules?: { limits?: Limits[]; settings?: Partial<SolverSettings> }
): Conflict[] {
  const out: Conflict[] = [];
  const seen = new Map<string, Lesson[]>();
  const blocked = new Set<string>();
  for (const a of availability) for (const s of a.slots) blocked.add(`${a.targetType}:${a.targetId}:${s}`);

  const perDay = new Map<string, Lesson[]>(); // "type:id:day" → lessons
  for (const l of lessons) {
    const keys: [TargetType, string][] = [
      ...l.classIds.map((id): [TargetType, string] => ['class', id]),
      ...l.teacherIds.map((id): [TargetType, string] => ['teacher', id]),
      ...(l.roomId ? [['room', l.roomId] as [TargetType, string]] : []),
    ];
    for (const [targetType, id] of keys) {
      if (targetType !== 'room') {
        const dk = `${targetType}:${id}:${l.day}`;
        const list = perDay.get(dk) ?? [];
        list.push(l);
        perDay.set(dk, list);
      }
      for (let k = 0; k < l.duration; k++) {
        const p = l.period + k;
        const key = `${targetType}:${id}:${l.day}-${p}`;
        const list = seen.get(key) ?? [];
        list.push(l);
        seen.set(key, list);
        if (blocked.has(key)) {
          out.push({ kind: 'unavailable', targetType, targetId: id, day: l.day, period: p, lessonIds: [l.id] });
        }
      }
    }
  }
  for (const [key, list] of seen) {
    if (list.length < 2) continue;
    const [targetType, id, slot] = key.split(':');
    const [day, period] = slot.split('-').map(Number);
    out.push({ kind: 'double', targetType: targetType as TargetType, targetId: id, day, period, lessonIds: list.map((l) => l.id) });
  }

  if (rules) {
    const settings = { ...DEFAULT_SOLVER, ...(rules.settings ?? {}) };
    const own = new Map<string, number>();
    for (const l of rules.limits ?? []) if (l.maxPerDay > 0) own.set(`${l.targetType}:${l.targetId}`, l.maxPerDay);
    for (const [key, list] of perDay) {
      const [targetType, id, day] = key.split(':');
      const lim = own.get(`${targetType}:${id}`) ?? (targetType === 'class' ? settings.classMaxPerDay : settings.teacherMaxPerDay);
      if (lim <= 0) continue;
      const count = list.reduce((s, l) => s + l.duration, 0);
      if (count > lim) {
        out.push({ kind: 'limit', targetType: targetType as TargetType, targetId: id, day: Number(day), period: 0, lessonIds: list.map((l) => l.id) });
      }
    }
  }
  return out;
}
