// Runs the solver on a real school's data taken from a FET timetable and
// compares the result with FET's own placement.  node scripts/test.cjs real
// (the data file scripts/realdata-import.json is not in the repository)
import * as fs from 'fs';
import * as path from 'path';
import { solve, findConflicts, countGaps } from '../src/lib/timetable/solver';
import { diagnose } from '../src/lib/timetable/diagnose';
import { planMerge, syncLessons } from '../src/lib/timetable/activity';
import type { Activity, Availability, Lesson } from '../src/lib/timetable/types';

interface Row { classes: string[]; subject: string; teachers: string[]; room: string | null; duration: number; perWeek: number; fixed: { day: number; period: number }[]; fet: { day: number; period: number }[] }

async function main() {
  const file = process.env.REALDATA_JSON || path.join(process.cwd(), 'scripts/realdata-import.json');
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const rows: Row[] = data.activities;
  const split: Activity[] = rows.map((a, i) => ({
    id: `a${i}`, subjectId: a.subject, classIds: a.classes, teacherIds: a.teachers, roomId: a.room, roomType: null,
    durations: new Array<number>(a.perWeek).fill(a.duration), fixedSlots: a.fixed.map((f) => ({ ...f, duration: a.duration })), note: null,
  }));
  // MERGE=0 keeps one row per lesson length, as in the FET file; by default rows are merged ("2+2+2+1")
  const plans = process.env.MERGE === '0' ? [] : planMerge(split);
  const gone = new Set(plans.flatMap((p) => p.remove));
  const kept = new Map(plans.map((p) => [p.keep.id, p.keep]));
  const activities = split.filter((a) => !gone.has(a.id)).map((a) => kept.get(a.id) ?? a);
  console.log(`rows ${split.length} → ${activities.length} (${plans.length} merged groups)`);
  const availability: Availability[] = [
    ...Object.entries(data.classBlocked as Record<string, string[]>).map(([id, slots]) => ({ targetType: 'class' as const, targetId: id, slots })),
    ...Object.entries(data.teacherBlocked as Record<string, string[]>).map(([id, slots]) => ({ targetType: 'teacher' as const, targetId: id, slots })),
  ];
  const D = 5, P = data.periods.length;
  const known = {
    subjects: new Set<string>(data.subjects.map((s: { name: string }) => s.name)), classes: new Set<string>(data.classes.map((c: { name: string }) => c.name)),
    teachers: new Set<string>(data.teachers), rooms: new Set<string>(data.rooms),
  };
  const issues = diagnose({ activities, days: D, periods: P, blocks: new Array(P).fill(0), availability, rooms: [], limits: [], known });
  console.log(`activities ${activities.length}, lessons ${activities.reduce((s, a) => s + a.durations.length, 0)}; pre-check: ${issues.filter((i) => i.severity === 'error').length} errors, ${issues.filter((i) => i.severity === 'warning').length} warnings`);
  for (const i of issues.slice(0, 8)) console.log('   ', i.severity, i.code, i.teacherId ?? i.classId ?? i.activityId ?? '', i.need ?? '', i.have ?? '');

  // FET's own timetable, measured with the same rules
  const fetSplit: Lesson[] = rows.flatMap((a, i) => a.fet.map((s, n) => ({ id: `a${i}:${n}`, activityId: `a${i}`, subjectId: a.subject, classIds: a.classes, teacherIds: a.teachers, roomId: a.room, day: s.day, period: s.period, duration: a.duration })));
  // the same step the app does when a timetable saved before a merge is opened
  const linked = syncLessons(fetSplit, activities, split);
  const fet = linked.lessons;
  console.log(`FET lessons re-linked to the merged rows: ${linked.updated} moved, ${linked.dropped} lost`);
  const fg = countGaps(fet, D, P, availability);
  // rows that could have every lesson on its own day but have two on the same day
  const sameDay = (ls: Lesson[]) => activities.filter((a) => a.durations.length <= D && new Set(ls.filter((l) => l.activityId === a.id).map((l) => l.day)).size < a.durations.length).length;
  console.log(`FET     : placed ${fet.length}, conflicts ${findConflicts(fet, availability).length}, class gaps ${fg.classGaps}, teacher gaps ${fg.teacherGaps}, rows with two lessons on one day ${sameDay(fet)}`);

  // SEEDS=20: how often does a run place everything? (the app picks a new random seed for every run)
  if (process.env.SEEDS) {
    const n = Number(process.env.SEEDS);
    const ms = Number(process.env.MS || 30000), improve = Number(process.env.IMPROVE || 4000);
    let full = 0, missing = 0, cg = 0, tg = 0, time = 0;
    let sd = 0;
    for (let seed = 1; seed <= n; seed++) {
      const r = await solve({ activities, days: D, periods: P, availability }, { timeLimitMs: ms, improveMs: improve, seed: seed * 7919 });
      if (r.unplaced.length === 0) full++;
      missing += r.unplaced.length; cg += r.classGaps; tg += r.teacherGaps; time += r.elapsedMs; sd += sameDay(r.lessons);
      if (r.unplaced.length) console.log(`  seed ${seed}: unplaced ${r.unplaced.length} — ${r.unplaced.map((u) => { const a = activities.find((x) => x.id === u.activityId)!; return `${a.subjectId} ${a.classIds.join('+')} ×${u.duration}`; }).join('; ')}`);
    }
    console.log(`${n} runs: all placed in ${full}, unplaced on average ${(missing / n).toFixed(2)}, class gaps ${(cg / n).toFixed(1)}, teacher gaps ${(tg / n).toFixed(1)}, rows with two lessons on one day ${(sd / n).toFixed(1)}, ${(time / n / 1000).toFixed(1)} s per run`);
    return;
  }
  for (const [label, ms, improve] of [['fast', 10000, 1500], ['normal', 30000, 4000], ['deep', 120000, 12000]] as const) {
    if (process.env.ONLY && process.env.ONLY !== label) continue;
    const r = await solve({ activities, days: D, periods: P, availability }, { timeLimitMs: ms, improveMs: improve, seed: 11 });
    console.log(`ours ${label.padEnd(6)}: placed ${r.lessons.length}/${r.total}, unplaced ${r.unplaced.length}, conflicts ${findConflicts(r.lessons, availability).length}, class gaps ${r.classGaps}, teacher gaps ${r.teacherGaps}, rows with two lessons on one day ${sameDay(r.lessons)}, ${(r.elapsedMs / 1000).toFixed(1)} s`);
    const why = new Map<string, number>();
    for (const u of r.unplaced) { const a = rows[Number(u.activityId.slice(1))]; const k = `${a.subject} · ${a.classes.join(', ')} — ${u.blockers.slice(0, 2).map((b) => `${b.targetId} ${b.busy}/${u.slots}`).join('; ')}`; why.set(k, (why.get(k) ?? 0) + 1); }
    for (const [k, n] of [...why].slice(0, 6)) console.log('     unplaced ×' + n, k);
  }
}
main();
