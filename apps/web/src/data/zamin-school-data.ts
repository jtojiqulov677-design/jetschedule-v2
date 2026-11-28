// ── ZAMIN xususiy maktabi — real school data ────────────────

// ── Types ───────────────────────────────────────────────────

export interface ZaminTeacher {
  id: string;
  name: string;
  shortName: string;
  subjects: string[]; // subject IDs they can teach
}

export interface ZaminSubject {
  id: string;
  name: string;
  shortName: string;
  color: string;
}

export interface ZaminClass {
  id: string;
  name: string;
  gradeLevel: number;
  language: 'uz' | 'rus';
}

export interface ZaminRoom {
  id: string;
  name: string;
  shortName: string;
  type: string;
}

export interface ZaminBellPeriod {
  id: string;
  order: number;
  label: string;
  startTime: string;
  endTime: string;
  type: 'lesson' | 'break' | 'lunch';
  durationMin: number;
}

export interface ZaminSchoolInfo {
  name: string;
  fullName: string;
  address: string;
  phone: string;
  daysPerWeek: number;
  lessonsPerDay: number;
  language: string;
}

// ── Subjects (34) ───────────────────────────────────────────

export const ZAMIN_SUBJECTS: ZaminSubject[] = [
  { id: 'zs1',  name: 'Matematika/SAT',       shortName: 'Mat',    color: '#3B82F6' },
  { id: 'zs2',  name: 'Ona tili',              shortName: 'OT',     color: '#22C55E' },
  { id: 'zs3',  name: "O'qish savodxonligi",   shortName: "O'q",    color: '#10B981' },
  { id: 'zs4',  name: 'Ingliz tili/IELTS',     shortName: 'Ing',    color: '#8B5CF6' },
  { id: 'zs5',  name: 'Jismoniy tarbiya',      shortName: 'JT',     color: '#EF4444' },
  { id: 'zs6',  name: 'Science',               shortName: 'Sci',    color: '#06B6D4' },
  { id: 'zs7',  name: 'Tarix',                 shortName: 'Tar',    color: '#A855F7' },
  { id: 'zs8',  name: 'Tarbiya',               shortName: 'Tarb',   color: '#F472B6' },
  { id: 'zs9',  name: "Tasviriy san'at",        shortName: 'TS',     color: '#FB923C' },
  { id: 'zs10', name: 'Musiqa madaniyati',     shortName: 'Mus',    color: '#EC4899' },
  { id: 'zs11', name: 'Texnologiya',           shortName: 'Tex',    color: '#64748B' },
  { id: 'zs12', name: 'Rus tili',              shortName: 'Rus',    color: '#0EA5E9' },
  { id: 'zs13', name: "O'zbek tili",            shortName: "O'zb",   color: '#16A34A' },
  { id: 'zs14', name: 'Lego',                  shortName: 'Lego',   color: '#FBBF24' },
  { id: 'zs15', name: 'Scratch',               shortName: 'Scr',    color: '#F97316' },
  { id: 'zs16', name: 'Comp science',          shortName: 'CS',     color: '#0891B2' },
  { id: 'zs17', name: 'Robotic',               shortName: 'Rob',    color: '#7C3AED' },
  { id: 'zs18', name: 'C++',                   shortName: 'C++',    color: '#2563EB' },
  { id: 'zs19', name: 'Python',                shortName: 'Py',     color: '#059669' },
  { id: 'zs20', name: 'AI NoCode',             shortName: 'AInc',   color: '#DC2626' },
  { id: 'zs21', name: 'Front-End',             shortName: 'FE',     color: '#DB2777' },
  { id: 'zs22', name: "Sun'iy intellekt",       shortName: 'SI',     color: '#9333EA' },
  { id: 'zs23', name: 'Cyber Security',        shortName: 'CySec',  color: '#B91C1C' },
  { id: 'zs24', name: 'F of BD',               shortName: 'FBD',    color: '#4338CA' },
  { id: 'zs25', name: 'ChQBT/NDP',             shortName: 'ChQ',    color: '#0369A1' },
  { id: 'zs26', name: 'Shaxsiy rivojlanish',   shortName: 'ShR',    color: '#15803D' },
  { id: 'zs27', name: 'Kelajak soati',         shortName: 'KS',     color: '#B45309' },
  { id: 'zs28', name: 'Self Study',            shortName: 'SS',     color: '#94A3B8' },
  { id: 'zs29', name: 'Self Study/Speaking',    shortName: 'SSp',    color: '#78716C' },
  { id: 'zs30', name: 'Self Study/SAT',        shortName: 'SSAT',   color: '#57534E' },
  { id: 'zs31', name: 'Uyga vazifa',           shortName: 'UV',     color: '#9CA3AF' },
  { id: 'zs32', name: "To'garak",               shortName: "To'g",   color: '#F59E0B' },
  { id: 'zs33', name: 'Bukvar',                shortName: 'Buk',    color: '#D946EF' },
  { id: 'zs34', name: 'Propis',                shortName: 'Pro',    color: '#A3A3A3' },
];

// ── Teachers (36) ───────────────────────────────────────────

export const ZAMIN_TEACHERS: ZaminTeacher[] = [
  { id: 'zt1',  name: 'Z.Zaripova',         shortName: 'Zarip',   subjects: ['zs1','zs2','zs3','zs6','zs8','zs9','zs10','zs11','zs31'] },
  { id: 'zt2',  name: 'G.Nurjanovona',      shortName: 'Nurj',    subjects: ['zs1','zs2','zs3','zs6','zs11','zs9','zs10','zs31','zs8'] },
  { id: 'zt3',  name: 'Kim Margarita',      shortName: 'Kim',     subjects: ['zs1','zs2','zs3','zs6','zs11','zs9','zs10','zs31','zs8'] },
  { id: 'zt4',  name: 'M.Ibragimova',       shortName: 'MIbr',    subjects: ['zs1','zs2','zs3','zs6','zs9','zs10','zs11'] },
  { id: 'zt5',  name: 'X.Abdulxayeva',      shortName: 'Abdu',    subjects: ['zs1','zs2','zs3','zs6','zs9','zs10','zs11','zs8'] },
  { id: 'zt6',  name: 'S.Bobokulova',       shortName: 'Bobo',    subjects: ['zs1','zs2','zs3','zs6','zs8','zs9','zs10'] },
  { id: 'zt7',  name: 'N.Raxmonova',        shortName: 'Raxm',    subjects: ['zs1','zs2','zs3','zs6','zs9','zs10','zs8','zs31'] },
  { id: 'zt8',  name: 'M.Fayzullayeva',     shortName: 'Fayz',    subjects: ['zs1','zs2','zs3','zs6','zs8','zs9','zs10'] },
  { id: 'zt9',  name: 'I.Xujakulova',       shortName: 'Xuja',    subjects: ['zs1','zs2','zs3','zs6','zs9','zs10','zs11','zs8'] },
  { id: 'zt10', name: 'N.Adiljanovna',      shortName: 'Adil',    subjects: ['zs4'] },
  { id: 'zt11', name: 'M.Shonazarova',      shortName: 'Shon',    subjects: ['zs4'] },
  { id: 'zt12', name: 'A.Ahmadshayeva',     shortName: 'Ahmad',   subjects: ['zs4'] },
  { id: 'zt13', name: 'D.Normamatov',       shortName: 'Norm',    subjects: ['zs4'] },
  { id: 'zt14', name: 'S.Djalilova',        shortName: 'Djal',    subjects: ['zs4','zs28','zs29'] },
  { id: 'zt15', name: 'F.Otamurodov',       shortName: 'Otam',    subjects: ['zs5'] },
  { id: 'zt16', name: 'A.Rahmatov',         shortName: 'ARah',    subjects: ['zs5'] },
  { id: 'zt17', name: 'R.Abdullayeva',      shortName: 'RAbdu',   subjects: ['zs5'] },
  { id: 'zt18', name: 'J.Elboyev',          shortName: 'Elbo',    subjects: ['zs25','zs5'] },
  { id: 'zt19', name: 'D.Abdisalomova',     shortName: 'Abdis',   subjects: ['zs12'] },
  { id: 'zt20', name: 'N.Uralova',          shortName: 'Ural',    subjects: ['zs13','zs7','zs8'] },
  { id: 'zt21', name: 'J.Tojikulov',        shortName: 'Toji',    subjects: ['zs18','zs20','zs24'] },
  { id: 'zt22', name: 'D.Dehqonov',         shortName: 'Dehq',    subjects: ['zs17','zs23'] },
  { id: 'zt23', name: 'A.Bekmurodov',       shortName: 'Bekm',    subjects: ['zs21'] },
  { id: 'zt24', name: 'M.Ibragimov',        shortName: 'MIbrag',  subjects: ['zs19','zs22'] },
  { id: 'zt25', name: 'M.Abidov',           shortName: 'Abid',    subjects: ['zs1'] },
  { id: 'zt26', name: 'T.Haydarov',         shortName: 'Hayd',    subjects: ['zs1'] },
  { id: 'zt27', name: 'H.Esanov',           shortName: 'Esan',    subjects: ['zs1'] },
  { id: 'zt28', name: 'S.Hasanova',         shortName: 'Hasan',   subjects: ['zs2','zs26','zs13'] },
  { id: 'zt29', name: 'A.Chatchenko',       shortName: 'Chatc',   subjects: ['zs6'] },
  { id: 'zt30', name: 'M.Nazimov',          shortName: 'Nazim',   subjects: ['zs7','zs8'] },
  { id: 'zt31', name: 'Z.Galabayeva',       shortName: 'Galab',   subjects: ['zs27'] },
  { id: 'zt32', name: "D.Qo'chqorova",      shortName: "Qo'ch",   subjects: ['zs27'] },
  { id: 'zt33', name: "Turg'unboyeva M",    shortName: "Turg'",   subjects: ['zs14','zs15','zs16'] },
  { id: 'zt34', name: 'K.Amirkulova',       shortName: 'Amir',    subjects: ['zs12'] },
  { id: 'zt35', name: 'Tokar R',            shortName: 'Tokar',   subjects: ['zs33','zs34','zs1','zs9','zs11','zs10','zs8','zs6'] },
  { id: 'zt36', name: 'Sh.Xabibova',        shortName: 'Xabib',   subjects: ['zs28','zs29'] },
];

// ── Classes (22) ────────────────────────────────────────────

export const ZAMIN_CLASSES: ZaminClass[] = [
  { id: 'zc1',  name: '0',       gradeLevel: 0,  language: 'uz'  },
  { id: 'zc2',  name: '1A uz',   gradeLevel: 1,  language: 'uz'  },
  { id: 'zc3',  name: '1A rus',  gradeLevel: 1,  language: 'rus' },
  { id: 'zc4',  name: '1B rus',  gradeLevel: 1,  language: 'rus' },
  { id: 'zc5',  name: '2A uz',   gradeLevel: 2,  language: 'uz'  },
  { id: 'zc6',  name: '2A rus',  gradeLevel: 2,  language: 'rus' },
  { id: 'zc7',  name: '3A uz',   gradeLevel: 3,  language: 'uz'  },
  { id: 'zc8',  name: '3A rus',  gradeLevel: 3,  language: 'rus' },
  { id: 'zc9',  name: '4A uz',   gradeLevel: 4,  language: 'uz'  },
  { id: 'zc10', name: '4A rus',  gradeLevel: 4,  language: 'rus' },
  { id: 'zc11', name: '5A uz',   gradeLevel: 5,  language: 'uz'  },
  { id: 'zc12', name: '5A rus',  gradeLevel: 5,  language: 'rus' },
  { id: 'zc13', name: '6A uz',   gradeLevel: 6,  language: 'uz'  },
  { id: 'zc14', name: '7A uz',   gradeLevel: 7,  language: 'uz'  },
  { id: 'zc15', name: '7A rus',  gradeLevel: 7,  language: 'rus' },
  { id: 'zc16', name: '8A uz',   gradeLevel: 8,  language: 'uz'  },
  { id: 'zc17', name: '9A uz',   gradeLevel: 9,  language: 'uz'  },
  { id: 'zc18', name: '9A rus',  gradeLevel: 9,  language: 'rus' },
  { id: 'zc19', name: '10A uz',  gradeLevel: 10, language: 'uz'  },
  { id: 'zc20', name: '10A rus', gradeLevel: 10, language: 'rus' },
  { id: 'zc21', name: '11A uz',  gradeLevel: 11, language: 'uz'  },
  { id: 'zc22', name: '11A rus', gradeLevel: 11, language: 'rus' },
];

// ── Rooms (7) ───────────────────────────────────────────────

export const ZAMIN_ROOMS: ZaminRoom[] = [
  { id: 'zr1', name: '101-xona',          shortName: '101',   type: 'classroom' },
  { id: 'zr2', name: '102-xona',          shortName: '102',   type: 'classroom' },
  { id: 'zr3', name: '103-xona',          shortName: '103',   type: 'classroom' },
  { id: 'zr4', name: '201-xona',          shortName: '201',   type: 'classroom' },
  { id: 'zr5', name: '202-xona (IT)',     shortName: '202',   type: 'it-lab'    },
  { id: 'zr6', name: 'Sport zal',         shortName: 'SZ',    type: 'gym'       },
  { id: 'zr7', name: 'Kutubxona',         shortName: 'Kutub', type: 'library'   },
];

// ── Bell Schedule ───────────────────────────────────────────

export const ZAMIN_BELL_SCHEDULE: ZaminBellPeriod[] = [
  { id: 'bp1',  order: 1,  label: '1-dars',     startTime: '09:00', endTime: '09:45', type: 'lesson', durationMin: 45 },
  { id: 'bp2',  order: 2,  label: 'Tanaffus',   startTime: '09:45', endTime: '09:55', type: 'break',  durationMin: 10 },
  { id: 'bp3',  order: 3,  label: '2-dars',     startTime: '09:55', endTime: '10:40', type: 'lesson', durationMin: 45 },
  { id: 'bp4',  order: 4,  label: 'Tanaffus',   startTime: '10:40', endTime: '10:50', type: 'break',  durationMin: 10 },
  { id: 'bp5',  order: 5,  label: '3-dars',     startTime: '10:50', endTime: '11:35', type: 'lesson', durationMin: 45 },
  { id: 'bp6',  order: 6,  label: 'Tanaffus',   startTime: '11:35', endTime: '11:45', type: 'break',  durationMin: 10 },
  { id: 'bp7',  order: 7,  label: '4-dars',     startTime: '11:45', endTime: '12:30', type: 'lesson', durationMin: 45 },
  { id: 'bp8',  order: 8,  label: 'Tushlik',    startTime: '12:30', endTime: '12:40', type: 'lunch',  durationMin: 10 },
  { id: 'bp9',  order: 9,  label: '5-dars',     startTime: '12:40', endTime: '13:25', type: 'lesson', durationMin: 45 },
  { id: 'bp10', order: 10, label: 'Tanaffus',   startTime: '13:25', endTime: '13:35', type: 'break',  durationMin: 10 },
  { id: 'bp11', order: 11, label: '6-dars',     startTime: '13:35', endTime: '14:20', type: 'lesson', durationMin: 45 },
  { id: 'bp12', order: 12, label: 'Tanaffus',   startTime: '14:20', endTime: '14:30', type: 'break',  durationMin: 10 },
  { id: 'bp13', order: 13, label: '7-dars',     startTime: '14:30', endTime: '15:15', type: 'lesson', durationMin: 45 },
  { id: 'bp14', order: 14, label: 'Tanaffus',   startTime: '15:15', endTime: '15:25', type: 'break',  durationMin: 10 },
  { id: 'bp15', order: 15, label: '8-dars',     startTime: '15:25', endTime: '16:10', type: 'lesson', durationMin: 45 },
  { id: 'bp16', order: 16, label: 'Tanaffus',   startTime: '16:10', endTime: '16:20', type: 'break',  durationMin: 10 },
  { id: 'bp17', order: 17, label: "To'garak",   startTime: '16:20', endTime: '17:10', type: 'lesson', durationMin: 50 },
];

// ── School Info ─────────────────────────────────────────────

export const ZAMIN_SCHOOL: ZaminSchoolInfo = {
  name: 'Zamin xususiy maktabi',
  fullName: 'Zamin xususiy umumta\'lim maktabi',
  address: 'Toshkent shahri',
  phone: '+998 71 000 00 00',
  daysPerWeek: 5,
  lessonsPerDay: 9, // 8 lessons + 1 to'garak
  language: 'uz',
};

// ── Helper functions ────────────────────────────────────────

export function getZaminTeacher(id: string): ZaminTeacher | undefined {
  return ZAMIN_TEACHERS.find((t) => t.id === id);
}

export function getZaminSubject(id: string): ZaminSubject | undefined {
  return ZAMIN_SUBJECTS.find((s) => s.id === id);
}

export function getZaminClass(id: string): ZaminClass | undefined {
  return ZAMIN_CLASSES.find((c) => c.id === id);
}

export function getZaminRoom(id: string): ZaminRoom | undefined {
  return ZAMIN_ROOMS.find((r) => r.id === id);
}

// ── Derived constants for timetable grid ────────────────────

/** Lesson-only periods for timetable grid (excludes breaks/lunch) */
export const ZAMIN_LESSON_PERIODS = ZAMIN_BELL_SCHEDULE.filter((p) => p.type === 'lesson');

/** Period labels for timetable header: ['1-dars (09:00-09:45)', ..., "To'garak (16:20-17:10)"] */
export const ZAMIN_PERIOD_LABELS = ZAMIN_LESSON_PERIODS.map(
  (p) => `${p.label} (${p.startTime}-${p.endTime})`
);

/** Day names (5-day week) */
export const ZAMIN_DAYS = ['mon', 'tue', 'wed', 'thu', 'fri'] as const;
export const ZAMIN_DAY_SHORT = ['Dush', 'Sesh', 'Chor', 'Pay', 'Jum'];

/** Teacher lookup by subject — which teachers can teach a given subject */
export function getTeachersForSubject(subjectId: string): ZaminTeacher[] {
  return ZAMIN_TEACHERS.filter((t) => t.subjects.includes(subjectId));
}

/** Subject lookup by teacher — which subjects a given teacher can teach */
export function getSubjectsForTeacher(teacherId: string): ZaminSubject[] {
  const teacher = getZaminTeacher(teacherId);
  if (!teacher) return [];
  return ZAMIN_SUBJECTS.filter((s) => teacher.subjects.includes(s.id));
}
