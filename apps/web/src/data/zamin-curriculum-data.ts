// ── Full curriculum for all 22 ZAMIN classes ─────────────────
// Based on real Zamin school PDF timetable data

interface CurriculumEntry {
  id: string;
  subjectId: string;
  teacherIds: string[];
  hoursPerWeek: number;
  lessonDuration: '1' | '2';
  preferredRoom: string;
  levelGroups?: { id: string; label: string; teacherId: string; roomId: string; combinedClassIds: string[] }[];
}

interface ClassCurriculum {
  id: string;
  name: string;
  grade: number;
  entries: CurriculumEntry[];
}

let _eid = 0;
function eid() { return `ce${++_eid}`; }

// ── Helper: boshlang'ich uz (grades 0-4) ────────────────────
// Teacher assignment: each boshlang'ich class has a primary teacher
// zt1=Z.Zaripova(1Auz), zt2=G.Nurjanovona(2Auz), zt5=X.Abdulxayeva(3Auz), zt9=I.Xujakulova(4Auz)
// zt6=S.Bobokulova(0)

function boshUz(classId: string, name: string, grade: number, primaryTeacher: string): ClassCurriculum {
  const entries: CurriculumEntry[] = [
    { id: eid(), subjectId: 'zs1',  teacherIds: [primaryTeacher], hoursPerWeek: grade === 0 ? 4 : 6, lessonDuration: '1', preferredRoom: '' },
    { id: eid(), subjectId: 'zs2',  teacherIds: [primaryTeacher], hoursPerWeek: 2, lessonDuration: '1', preferredRoom: '' },
    { id: eid(), subjectId: 'zs3',  teacherIds: [primaryTeacher], hoursPerWeek: grade === 0 ? 3 : 4, lessonDuration: '1', preferredRoom: '' },
    { id: eid(), subjectId: 'zs4',  teacherIds: ['zt10'],        hoursPerWeek: 3, lessonDuration: '1', preferredRoom: '' },
    { id: eid(), subjectId: 'zs6',  teacherIds: [primaryTeacher], hoursPerWeek: 1, lessonDuration: '1', preferredRoom: '' },
    { id: eid(), subjectId: 'zs8',  teacherIds: [primaryTeacher], hoursPerWeek: 1, lessonDuration: '1', preferredRoom: '' },
    { id: eid(), subjectId: 'zs5',  teacherIds: ['zt15', 'zt17'], hoursPerWeek: 2, lessonDuration: '1', preferredRoom: 'zr6' },
    { id: eid(), subjectId: 'zs9',  teacherIds: [primaryTeacher], hoursPerWeek: 1, lessonDuration: '1', preferredRoom: '' },
    { id: eid(), subjectId: 'zs10', teacherIds: [primaryTeacher], hoursPerWeek: 1, lessonDuration: '1', preferredRoom: '' },
    { id: eid(), subjectId: 'zs11', teacherIds: [primaryTeacher], hoursPerWeek: 1, lessonDuration: '1', preferredRoom: '' },
  ];
  if (grade >= 3) {
    entries.push({ id: eid(), subjectId: 'zs15', teacherIds: ['zt33'], hoursPerWeek: 1, lessonDuration: '1', preferredRoom: 'zr5' });
  }
  if (grade >= 2) {
    entries.push({ id: eid(), subjectId: 'zs14', teacherIds: ['zt33'], hoursPerWeek: 1, lessonDuration: '1', preferredRoom: '' });
  }
  return { id: classId, name, grade, entries };
}

// ── Helper: boshlang'ich rus (grades 1-4) ───────────────────
// Primary teachers: zt3=Kim Margarita(1Arus), zt4=M.Ibragimova(1Brus), zt7=N.Raxmonova(2Arus), zt8=M.Fayzullayeva(3Arus), zt35=Tokar R(4Arus)
function boshRus(classId: string, name: string, grade: number, primaryTeacher: string): ClassCurriculum {
  const entries: CurriculumEntry[] = [
    { id: eid(), subjectId: 'zs1',  teacherIds: [primaryTeacher], hoursPerWeek: 6, lessonDuration: '1', preferredRoom: '' },
    { id: eid(), subjectId: 'zs12', teacherIds: [primaryTeacher], hoursPerWeek: 2, lessonDuration: '1', preferredRoom: '' }, // Rus tili (rodnoy)
    { id: eid(), subjectId: 'zs33', teacherIds: [primaryTeacher], hoursPerWeek: grade === 1 ? 4 : 3, lessonDuration: '1', preferredRoom: '' }, // Bukvar/Chtenie
    { id: eid(), subjectId: 'zs13', teacherIds: ['zt20'],        hoursPerWeek: 2, lessonDuration: '1', preferredRoom: '' }, // O'zbek tili
    { id: eid(), subjectId: 'zs4',  teacherIds: ['zt10'],        hoursPerWeek: 3, lessonDuration: '1', preferredRoom: '' },
    { id: eid(), subjectId: 'zs6',  teacherIds: [primaryTeacher], hoursPerWeek: 1, lessonDuration: '1', preferredRoom: '' },
    { id: eid(), subjectId: 'zs8',  teacherIds: [primaryTeacher], hoursPerWeek: 1, lessonDuration: '1', preferredRoom: '' },
    { id: eid(), subjectId: 'zs5',  teacherIds: ['zt15', 'zt17'], hoursPerWeek: 2, lessonDuration: '1', preferredRoom: 'zr6' },
    { id: eid(), subjectId: 'zs9',  teacherIds: [primaryTeacher], hoursPerWeek: 1, lessonDuration: '1', preferredRoom: '' },
    { id: eid(), subjectId: 'zs10', teacherIds: [primaryTeacher], hoursPerWeek: 1, lessonDuration: '1', preferredRoom: '' },
    { id: eid(), subjectId: 'zs11', teacherIds: [primaryTeacher], hoursPerWeek: 1, lessonDuration: '1', preferredRoom: '' },
  ];
  if (grade >= 3) {
    entries.push({ id: eid(), subjectId: 'zs15', teacherIds: ['zt33'], hoursPerWeek: 1, lessonDuration: '1', preferredRoom: 'zr5' });
  }
  if (grade >= 2) {
    entries.push({ id: eid(), subjectId: 'zs14', teacherIds: ['zt33'], hoursPerWeek: 1, lessonDuration: '1', preferredRoom: '' });
  }
  return { id: classId, name, grade, entries };
}

// ── Helper: yuqori uz (grades 5-11) ─────────────────────────
function yuqoriUz(classId: string, name: string, grade: number, mathTeacher: string, engTeachers: string[], sciTeacher: string, itSubject: string, itTeacher: string): ClassCurriculum {
  const mathHours = grade >= 10 ? 5 : grade >= 7 ? 4 : 3;
  const engHours = 4;
  const entries: CurriculumEntry[] = [
    { id: eid(), subjectId: 'zs1',  teacherIds: [mathTeacher], hoursPerWeek: mathHours, lessonDuration: grade >= 9 ? '2' : '1', preferredRoom: '' },
    { id: eid(), subjectId: 'zs2',  teacherIds: ['zt28'],      hoursPerWeek: 1, lessonDuration: '1', preferredRoom: '' },
    { id: eid(), subjectId: 'zs4',  teacherIds: engTeachers,   hoursPerWeek: engHours, lessonDuration: '1', preferredRoom: '',
      ...(engTeachers.length > 1 ? {
        levelGroups: [
          { id: eid(), label: 'Group 1', teacherId: engTeachers[0], roomId: '', combinedClassIds: [classId] },
          { id: eid(), label: 'Group 2', teacherId: engTeachers[1], roomId: '', combinedClassIds: [classId] },
        ],
      } : {}),
    },
    { id: eid(), subjectId: 'zs6',  teacherIds: [sciTeacher],  hoursPerWeek: 2, lessonDuration: '1', preferredRoom: '' },
    { id: eid(), subjectId: 'zs7',  teacherIds: ['zt30'],      hoursPerWeek: 2, lessonDuration: '1', preferredRoom: '' },
    { id: eid(), subjectId: itSubject, teacherIds: [itTeacher], hoursPerWeek: 3, lessonDuration: '1', preferredRoom: 'zr5' },
    { id: eid(), subjectId: 'zs5',  teacherIds: ['zt16', 'zt17'], hoursPerWeek: 2, lessonDuration: '1', preferredRoom: 'zr6' },
    { id: eid(), subjectId: 'zs12', teacherIds: ['zt19'],      hoursPerWeek: 1, lessonDuration: '1', preferredRoom: '' },
    { id: eid(), subjectId: 'zs26', teacherIds: ['zt28'],      hoursPerWeek: 1, lessonDuration: '1', preferredRoom: '' },
    { id: eid(), subjectId: 'zs25', teacherIds: ['zt18'],      hoursPerWeek: 1, lessonDuration: '1', preferredRoom: '' },
  ];
  // Add Robotic for grades 5-7
  if (grade >= 5 && grade <= 7) {
    entries.push({ id: eid(), subjectId: 'zs17', teacherIds: ['zt22'], hoursPerWeek: 2, lessonDuration: '1', preferredRoom: '' });
  }
  // Kelajak soati for grade 5-8
  if (grade >= 5 && grade <= 8) {
    entries.push({ id: eid(), subjectId: 'zs27', teacherIds: ['zt31'], hoursPerWeek: 1, lessonDuration: '1', preferredRoom: '' });
  }
  // Self Study for grade 9+
  if (grade >= 9) {
    entries.push({ id: eid(), subjectId: 'zs28', teacherIds: ['zt36'], hoursPerWeek: 2, lessonDuration: '1', preferredRoom: '' });
  }
  // Additional IT for grade 10+
  if (grade >= 10) {
    const extraIT = itSubject === 'zs18' ? 'zs19' : 'zs22';
    const extraTeacher = itSubject === 'zs18' ? 'zt24' : 'zt21';
    entries.push({ id: eid(), subjectId: extraIT, teacherIds: [extraTeacher], hoursPerWeek: 2, lessonDuration: '1', preferredRoom: 'zr5' });
  }
  return { id: classId, name, grade, entries };
}

// ── Helper: yuqori rus (grades 5-11) ────────────────────────
function yuqoriRus(classId: string, name: string, grade: number, mathTeacher: string, engTeachers: string[], sciTeacher: string, itSubject: string, itTeacher: string): ClassCurriculum {
  const base = yuqoriUz(classId, name, grade, mathTeacher, engTeachers, sciTeacher, itSubject, itTeacher);
  // Replace Ona tili (zs2) with Rus tili (zs12) as main language and add O'zbek tili
  base.entries = base.entries.map((e) => {
    if (e.subjectId === 'zs2') return { ...e, subjectId: 'zs12', teacherIds: ['zt34'] }; // Rus tili (K.Amirkulova)
    if (e.subjectId === 'zs12') return { ...e, subjectId: 'zs13', teacherIds: ['zt20'] }; // O'zbek tili (N.Uralova)
    return e;
  });
  return base;
}

// ── Build all 22 classes ────────────────────────────────────

export const ZAMIN_CURRICULUM: ClassCurriculum[] = [
  // zc1: 0 class
  boshUz('zc1', '0', 0, 'zt6'),

  // zc2: 1A uz
  boshUz('zc2', '1A uz', 1, 'zt1'),

  // zc3: 1A rus
  boshRus('zc3', '1A rus', 1, 'zt3'),

  // zc4: 1B rus
  boshRus('zc4', '1B rus', 1, 'zt4'),

  // zc5: 2A uz
  boshUz('zc5', '2A uz', 2, 'zt2'),

  // zc6: 2A rus
  boshRus('zc6', '2A rus', 2, 'zt7'),

  // zc7: 3A uz
  boshUz('zc7', '3A uz', 3, 'zt5'),

  // zc8: 3A rus
  boshRus('zc8', '3A rus', 3, 'zt8'),

  // zc9: 4A uz
  boshUz('zc9', '4A uz', 4, 'zt9'),

  // zc10: 4A rus
  boshRus('zc10', '4A rus', 4, 'zt35'),

  // zc11: 5A uz — C++ (zt21), Eng: zt11+zt12
  yuqoriUz('zc11', '5A uz', 5, 'zt26', ['zt11', 'zt12'], 'zt29', 'zs18', 'zt21'),

  // zc12: 5A rus — C++ (zt21), Eng: zt13+zt14
  yuqoriRus('zc12', '5A rus', 5, 'zt26', ['zt13', 'zt14'], 'zt29', 'zs18', 'zt21'),

  // zc13: 6A uz — C++ (zt21), Eng: zt11+zt12
  yuqoriUz('zc13', '6A uz', 6, 'zt26', ['zt11', 'zt12'], 'zt29', 'zs18', 'zt21'),

  // zc14: 7A uz — Python (zt24), Eng: zt11+zt12
  yuqoriUz('zc14', '7A uz', 7, 'zt25', ['zt11', 'zt12'], 'zt29', 'zs19', 'zt24'),

  // zc15: 7A rus — Python (zt24), Eng: zt13+zt14
  yuqoriRus('zc15', '7A rus', 7, 'zt25', ['zt13', 'zt14'], 'zt29', 'zs19', 'zt24'),

  // zc16: 8A uz — C++ (zt21), Eng: zt11+zt12
  yuqoriUz('zc16', '8A uz', 8, 'zt25', ['zt11', 'zt12'], 'zt29', 'zs18', 'zt21'),

  // zc17: 9A uz — C++ (zt21), Eng: zt13+zt14
  yuqoriUz('zc17', '9A uz', 9, 'zt25', ['zt13', 'zt14'], 'zt29', 'zs18', 'zt21'),

  // zc18: 9A rus — C++ (zt21), Eng: zt11+zt12
  yuqoriRus('zc18', '9A rus', 9, 'zt27', ['zt11', 'zt12'], 'zt29', 'zs18', 'zt21'),

  // zc19: 10A uz — Front-End (zt23), Eng: zt13+zt14
  yuqoriUz('zc19', '10A uz', 10, 'zt27', ['zt13', 'zt14'], 'zt29', 'zs21', 'zt23'),

  // zc20: 10A rus — AI NoCode (zt21), Eng: zt11+zt12
  yuqoriRus('zc20', '10A rus', 10, 'zt27', ['zt11', 'zt12'], 'zt29', 'zs20', 'zt21'),

  // zc21: 11A uz — Sun'iy intellekt (zt24), Eng: zt13+zt14
  yuqoriUz('zc21', '11A uz', 11, 'zt27', ['zt13', 'zt14'], 'zt29', 'zs22', 'zt24'),

  // zc22: 11A rus — Cyber Security (zt22), Eng: zt11+zt12
  yuqoriRus('zc22', '11A rus', 11, 'zt27', ['zt11', 'zt12'], 'zt29', 'zs23', 'zt22'),
];
