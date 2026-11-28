'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import {
  GraduationCap, BookOpen, Plus, CalendarDays, Check, X,
  Pencil, FileText, Clock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { ZAMIN_CLASSES, ZAMIN_SUBJECTS } from '@/data/zamin-school-data';
import { useSchoolData } from '@/contexts/SchoolDataContext';

// ── Types ──────────────────────────────────────────────────────

type GradeType = 'daily' | 'homework' | 'test' | 'exam' | 'project';

interface GradeCell {
  value: number; // 1-5
  type: GradeType;
}

interface StudentGrades {
  id: string;
  name: string;
  grades: Record<string, GradeCell | null>; // date -> grade
}

interface HomeworkItem {
  id: string;
  title: string;
  subject: string;
  subjectColor: string;
  className: string;
  description: string;
  dueDate: string;
  assignedDate: string;
  isCompleted: boolean;
}

// ── Grade color helper ─────────────────────────────────────────

function gradeColor(value: number): string {
  switch (value) {
    case 5: return 'bg-emerald-500 text-white';
    case 4: return 'bg-blue-500 text-white';
    case 3: return 'bg-yellow-500 text-white';
    case 2: return 'bg-orange-500 text-white';
    case 1: return 'bg-red-500 text-white';
    default: return 'bg-muted text-muted-foreground';
  }
}

function gradeColorLight(value: number): string {
  switch (value) {
    case 5: return 'text-emerald-600 bg-emerald-50';
    case 4: return 'text-blue-600 bg-blue-50';
    case 3: return 'text-yellow-600 bg-yellow-50';
    case 2: return 'text-orange-600 bg-orange-50';
    case 1: return 'text-red-600 bg-red-50';
    default: return 'text-muted-foreground bg-muted';
  }
}

// ── Mock data ──────────────────────────────────────────────────

const DATES = ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27'];

const MOCK_STUDENTS: StudentGrades[] = [
  { id: '1', name: 'Abdullayev Nodir', grades: { '2026-11-23': { value: 5, type: 'daily' }, '2026-11-24': { value: 4, type: 'daily' }, '2026-11-25': null, '2026-11-26': { value: 5, type: 'test' }, '2026-11-27': { value: 4, type: 'daily' } } },
  { id: '2', name: 'Ahmedova Nilufar', grades: { '2026-11-23': { value: 4, type: 'daily' }, '2026-11-24': { value: 5, type: 'daily' }, '2026-11-25': { value: 5, type: 'homework' }, '2026-11-26': { value: 4, type: 'test' }, '2026-11-27': null } },
  { id: '3', name: 'Aliyev Sardor', grades: { '2026-11-23': { value: 3, type: 'daily' }, '2026-11-24': null, '2026-11-25': { value: 2, type: 'homework' }, '2026-11-26': { value: 3, type: 'test' }, '2026-11-27': { value: 3, type: 'daily' } } },
  { id: '4', name: 'Baxtiyorov Sherzod', grades: { '2026-11-23': { value: 5, type: 'daily' }, '2026-11-24': { value: 5, type: 'daily' }, '2026-11-25': { value: 4, type: 'homework' }, '2026-11-26': { value: 5, type: 'test' }, '2026-11-27': { value: 5, type: 'daily' } } },
  { id: '5', name: 'Ergasheva Madina', grades: { '2026-11-23': null, '2026-11-24': { value: 4, type: 'daily' }, '2026-11-25': { value: 4, type: 'homework' }, '2026-11-26': { value: 3, type: 'test' }, '2026-11-27': { value: 4, type: 'daily' } } },
  { id: '6', name: 'Fayzullayev Otabek', grades: { '2026-11-23': { value: 2, type: 'daily' }, '2026-11-24': { value: 3, type: 'daily' }, '2026-11-25': { value: 3, type: 'homework' }, '2026-11-26': { value: 2, type: 'test' }, '2026-11-27': { value: 3, type: 'daily' } } },
  { id: '7', name: 'Ganiyeva Dildora', grades: { '2026-11-23': { value: 4, type: 'daily' }, '2026-11-24': { value: 4, type: 'daily' }, '2026-11-25': { value: 5, type: 'homework' }, '2026-11-26': { value: 4, type: 'test' }, '2026-11-27': { value: 5, type: 'daily' } } },
  { id: '8', name: 'Hasanova Shoira', grades: { '2026-11-23': { value: 5, type: 'daily' }, '2026-11-24': { value: 5, type: 'daily' }, '2026-11-25': { value: 5, type: 'homework' }, '2026-11-26': { value: 5, type: 'test' }, '2026-11-27': { value: 5, type: 'daily' } } },
  { id: '9', name: 'Ibragimov Azizbek', grades: { '2026-11-23': { value: 3, type: 'daily' }, '2026-11-24': { value: 4, type: 'daily' }, '2026-11-25': null, '2026-11-26': { value: 4, type: 'test' }, '2026-11-27': { value: 3, type: 'daily' } } },
  { id: '10', name: 'Jurayeva Kamola', grades: { '2026-11-23': { value: 1, type: 'daily' }, '2026-11-24': { value: 3, type: 'daily' }, '2026-11-25': { value: 3, type: 'homework' }, '2026-11-26': { value: 4, type: 'test' }, '2026-11-27': { value: 4, type: 'daily' } } },
];

const MOCK_HOMEWORK: HomeworkItem[] = [
  { id: '1', title: 'Algebraik ifodalar', subject: 'Matematika/SAT', subjectColor: 'bg-blue-500', className: '5A uz', description: '45-bet, 1-10 misollar', dueDate: '2026-11-28', assignedDate: '2026-11-25', isCompleted: false },
  { id: '2', title: "Bahor haqida insho", subject: 'Ona tili', subjectColor: 'bg-emerald-500', className: '5A uz', description: "Bahor fasli haqida 1 betlik insho yozing", dueDate: '2026-11-29', assignedDate: '2026-11-26', isCompleted: false },
  { id: '3', title: 'Unit 5 vocabulary', subject: 'Ingliz tili/IELTS', subjectColor: 'bg-purple-500', className: '5A uz', description: "Learn new words from Unit 5, write sentences", dueDate: '2026-11-27', assignedDate: '2026-11-24', isCompleted: true },
  { id: '4', title: "O'zbekiston tarixi — 5-bob", subject: 'Tarix', subjectColor: 'bg-orange-500', className: '9A uz', description: "5-bobni o'qib, savollarga javob yozing", dueDate: '2026-11-30', assignedDate: '2026-11-26', isCompleted: false },
  { id: '5', title: 'C++ dasturlash — 3-topshiriq', subject: 'C++', subjectColor: 'bg-blue-600', className: '5A uz', description: "Massivlar bilan ishlash dasturini yozing", dueDate: '2026-12-01', assignedDate: '2026-11-27', isCompleted: false },
];

function formatDateShort(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('uz', { day: '2-digit', month: '2-digit' });
}

function computeAverage(grades: Record<string, GradeCell | null>): number {
  const values = Object.values(grades).filter((g): g is GradeCell => g !== null).map((g) => g.value);
  if (values.length === 0) return 0;
  return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
}

// ── Main Page ──────────────────────────────────────────────────

export default function GradesPage() {
  const t = useTranslations('grades');

  const storeClasses = useSchoolData((s) => s.classes);
  const storeSubjects = useSchoolData((s) => s.subjects);
  const classesList = storeClasses.length > 0 ? storeClasses : ZAMIN_CLASSES;
  const subjectsList = storeSubjects.length > 0 ? storeSubjects : ZAMIN_SUBJECTS;

  const [activeTab, setActiveTab] = React.useState('grades');
  const [selectedClass, setSelectedClass] = React.useState('5A uz');
  const [selectedSubject, setSelectedSubject] = React.useState('zs1');
  const [dateFrom, setDateFrom] = React.useState('2026-11-23');
  const [dateTo, setDateTo] = React.useState('2026-11-27');
  const [students, setStudents] = React.useState<StudentGrades[]>(MOCK_STUDENTS);
  const [homework, setHomework] = React.useState<HomeworkItem[]>(MOCK_HOMEWORK);

  // Grade edit dialog state
  const [editingCell, setEditingCell] = React.useState<{ studentId: string; date: string } | null>(null);
  const [editGradeValue, setEditGradeValue] = React.useState('5');
  const [editGradeType, setEditGradeType] = React.useState<GradeType>('daily');
  const [gradeDialogOpen, setGradeDialogOpen] = React.useState(false);

  // Homework dialog state
  const [hwDialogOpen, setHwDialogOpen] = React.useState(false);
  const [newHwTitle, setNewHwTitle] = React.useState('');
  const [newHwDesc, setNewHwDesc] = React.useState('');
  const [newHwDue, setNewHwDue] = React.useState('');
  const [newHwSubject, setNewHwSubject] = React.useState('Matematika/SAT');
  const [newHwClass, setNewHwClass] = React.useState('5A uz');

  const openGradeDialog = (studentId: string, date: string) => {
    const student = students.find((s) => s.id === studentId);
    const existing = student?.grades[date];
    setEditingCell({ studentId, date });
    setEditGradeValue(existing ? String(existing.value) : '5');
    setEditGradeType(existing?.type || 'daily');
    setGradeDialogOpen(true);
  };

  const saveGrade = () => {
    if (!editingCell) return;
    setStudents((prev) =>
      prev.map((s) => {
        if (s.id !== editingCell.studentId) return s;
        return {
          ...s,
          grades: {
            ...s.grades,
            [editingCell.date]: { value: parseInt(editGradeValue), type: editGradeType },
          },
        };
      })
    );
    setGradeDialogOpen(false);
    setEditingCell(null);
  };

  const selectedSubjectObj = subjectsList.find((s) => s.id === selectedSubject);

  const addHomework = () => {
    if (!newHwTitle.trim() || !newHwDue) return;
    const sub = subjectsList.find((s) => s.name === newHwSubject);
    const newItem: HomeworkItem = {
      id: String(Date.now()),
      title: newHwTitle,
      subject: newHwSubject,
      subjectColor: sub ? `bg-[${sub.color}]` : 'bg-gray-500',
      className: newHwClass,
      description: newHwDesc,
      dueDate: newHwDue,
      assignedDate: new Date().toISOString().slice(0, 10),
      isCompleted: false,
    };
    setHomework((prev) => [newItem, ...prev]);
    setNewHwTitle('');
    setNewHwDesc('');
    setNewHwDue('');
    setHwDialogOpen(false);
  };

  const toggleHomeworkComplete = (id: string) => {
    setHomework((prev) =>
      prev.map((hw) => (hw.id === id ? { ...hw, isCompleted: !hw.isCompleted } : hw))
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <GraduationCap className="size-8 text-indigo-600" />
          <div>
            <h1 className="text-2xl font-bold">{t('title')}</h1>
            <p className="text-sm text-muted-foreground">{t('classReport')}</p>
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="grades">
            <GraduationCap className="size-4 mr-1" />
            {t('title')}
          </TabsTrigger>
          <TabsTrigger value="homework">
            <BookOpen className="size-4 mr-1" />
            {t('homework')}
          </TabsTrigger>
        </TabsList>

        {/* ── Grades Tab ──────────────────────────────────────── */}
        <TabsContent value="grades" className="space-y-4">
          {/* Filter bar */}
          <div className="flex flex-col sm:flex-row gap-3 flex-wrap">
            <Select value={selectedClass} onValueChange={(v) => v && setSelectedClass(v)}>
              <SelectTrigger className="w-[140px]">
                <SelectValue>{selectedClass} sinf</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {classesList.map((cls) => (
                  <SelectItem key={cls.id} value={cls.name}>{cls.name} sinf</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={selectedSubject} onValueChange={(v) => v && setSelectedSubject(v)}>
              <SelectTrigger className="w-[200px]">
                <SelectValue>
                  {selectedSubjectObj?.name ?? selectedSubject}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {subjectsList.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex items-center gap-2">
              <CalendarDays className="size-4 text-muted-foreground" />
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-[150px]"
              />
              <span className="text-muted-foreground">—</span>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-[150px]"
              />
            </div>
          </div>

          {/* Grade Table */}
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b bg-muted/50">
                      <th className="p-3 text-left text-sm font-medium w-10">#</th>
                      <th className="p-3 text-left text-sm font-medium min-w-[180px]">{t('student')}</th>
                      {DATES.map((date) => (
                        <th key={date} className="p-3 text-center text-sm font-medium w-20">
                          {formatDateShort(date)}
                        </th>
                      ))}
                      <th className="p-3 text-center text-sm font-medium w-20">{t('average')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((student, idx) => {
                      const avg = computeAverage(student.grades);
                      return (
                        <tr key={student.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                          <td className="p-3 text-sm text-muted-foreground tabular-nums">{idx + 1}</td>
                          <td className="p-3 text-sm font-medium">{student.name}</td>
                          {DATES.map((date) => {
                            const grade = student.grades[date];
                            return (
                              <td key={date} className="p-3 text-center">
                                <button
                                  onClick={() => openGradeDialog(student.id, date)}
                                  className={`
                                    inline-flex items-center justify-center rounded-lg size-9 text-sm font-bold
                                    transition-all hover:scale-110 hover:shadow-md cursor-pointer
                                    ${grade ? gradeColor(grade.value) : 'bg-muted/50 text-muted-foreground hover:bg-muted border border-dashed border-muted-foreground/30'}
                                  `}
                                  title={grade ? `${grade.value} (${grade.type})` : t('addGrade')}
                                >
                                  {grade ? grade.value : <Plus className="size-3" />}
                                </button>
                              </td>
                            );
                          })}
                          <td className="p-3 text-center">
                            {avg > 0 ? (
                              <span className={`inline-flex items-center justify-center rounded-lg px-2.5 py-1 text-sm font-bold ${gradeColorLight(Math.round(avg))}`}>
                                {avg}
                              </span>
                            ) : (
                              <span className="text-sm text-muted-foreground">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Grade Legend */}
          <div className="flex flex-wrap gap-3 text-sm">
            {[
              { v: 5, label: t('excellent') },
              { v: 4, label: t('good') },
              { v: 3, label: t('satisfactory') },
              { v: 2, label: t('poor') },
              { v: 1, label: t('veryPoor') },
            ].map(({ v, label }) => (
              <div key={v} className="flex items-center gap-1.5">
                <span className={`inline-flex items-center justify-center rounded size-6 text-xs font-bold ${gradeColor(v)}`}>
                  {v}
                </span>
                <span className="text-muted-foreground">{label}</span>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* ── Homework Tab ────────────────────────────────────── */}
        <TabsContent value="homework" className="space-y-4">
          {/* Add Homework Button */}
          <div className="flex justify-end">
            <Dialog open={hwDialogOpen} onOpenChange={setHwDialogOpen}>
              <DialogTrigger
                render={<Button />}
              >
                <Plus className="size-4 mr-1" />
                {t('addHomework')}
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{t('addHomework')}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-2">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label>{t('subject')}</Label>
                      <Select value={newHwSubject} onValueChange={(v) => v && setNewHwSubject(v)}>
                        <SelectTrigger>
                          <SelectValue>{newHwSubject}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {subjectsList.slice(0, 12).map((s) => (
                            <SelectItem key={s.id} value={s.name}>{s.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Sinf</Label>
                      <Select value={newHwClass} onValueChange={(v) => v && setNewHwClass(v)}>
                        <SelectTrigger>
                          <SelectValue>{newHwClass}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {classesList.map((cls) => (
                            <SelectItem key={cls.id} value={cls.name}>{cls.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Sarlavha</Label>
                    <Input
                      value={newHwTitle}
                      onChange={(e) => setNewHwTitle(e.target.value)}
                      placeholder="Uy vazifa sarlavhasi..."
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{t('description')}</Label>
                    <Textarea
                      value={newHwDesc}
                      onChange={(e) => setNewHwDesc(e.target.value)}
                      placeholder="Batafsil ma'lumot..."
                      rows={3}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{t('dueDate')}</Label>
                    <Input
                      type="date"
                      value={newHwDue}
                      onChange={(e) => setNewHwDue(e.target.value)}
                    />
                  </div>
                  <Button onClick={addHomework} className="w-full">
                    <Plus className="size-4 mr-1" />
                    {t('addHomework')}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Homework Cards */}
          <div className="grid gap-3">
            {homework.map((hw) => (
              <Card key={hw.id} className={`transition-all ${hw.isCompleted ? 'opacity-60' : ''}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      {/* Subject color dot */}
                      <div className={`size-3 rounded-full mt-1.5 shrink-0 ${hw.subjectColor}`} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className={`font-medium ${hw.isCompleted ? 'line-through' : ''}`}>
                            {hw.title}
                          </h3>
                          <Badge variant="secondary" className="text-xs">
                            {hw.subject}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {hw.className}
                          </Badge>
                        </div>
                        {hw.description && (
                          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                            {hw.description}
                          </p>
                        )}
                        <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <CalendarDays className="size-3" />
                            {t('assignedDate')}: {formatDateShort(hw.assignedDate)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="size-3" />
                            {t('dueDate')}: {formatDateShort(hw.dueDate)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge
                        variant={hw.isCompleted ? 'default' : 'secondary'}
                        className={`cursor-pointer transition-all ${hw.isCompleted ? 'bg-emerald-500 hover:bg-emerald-600' : 'hover:bg-muted'}`}
                        onClick={() => toggleHomeworkComplete(hw.id)}
                      >
                        {hw.isCompleted ? (
                          <>
                            <Check className="size-3 mr-1" />
                            {t('completed')}
                          </>
                        ) : (
                          <>
                            <X className="size-3 mr-1" />
                            {t('notCompleted')}
                          </>
                        )}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* ── Grade Edit Dialog ───────────────────────────────── */}
      <Dialog open={gradeDialogOpen} onOpenChange={setGradeDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('addGrade')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            {editingCell && (
              <p className="text-sm text-muted-foreground">
                {students.find((s) => s.id === editingCell.studentId)?.name} — {formatDateShort(editingCell.date)}
              </p>
            )}
            <div className="space-y-2">
              <Label>{t('grade')}</Label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((v) => (
                  <button
                    key={v}
                    onClick={() => setEditGradeValue(String(v))}
                    className={`
                      size-12 rounded-lg text-lg font-bold transition-all
                      ${editGradeValue === String(v) ? gradeColor(v) + ' scale-110 shadow-md ring-2 ring-offset-2' : 'bg-muted hover:bg-muted/80'}
                    `}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>{t('type')}</Label>
              <Select value={editGradeType} onValueChange={(v) => v && setEditGradeType(v as GradeType)}>
                <SelectTrigger>
                  <SelectValue>{t(editGradeType)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">{t('daily')}</SelectItem>
                  <SelectItem value="homework">{t('homework')}</SelectItem>
                  <SelectItem value="test">{t('test')}</SelectItem>
                  <SelectItem value="exam">{t('exam')}</SelectItem>
                  <SelectItem value="project">{t('project')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={saveGrade} className="w-full">
              <Check className="size-4 mr-1" />
              {t('addGrade')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
