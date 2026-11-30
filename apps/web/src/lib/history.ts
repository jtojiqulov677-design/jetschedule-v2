import { prisma } from '@/lib/prisma';

export type HistoryAction = 'create' | 'update' | 'delete' | 'generate' | 'save' | 'import' | 'merge';
export type HistoryEntity =
  | 'teacher' | 'subject' | 'class' | 'room' | 'bell' | 'activity'
  | 'availability' | 'limits' | 'rules' | 'profile' | 'timetable' | 'account';

/** Records one line of the user's history. Never fails the request it belongs to. */
export async function logHistory(userId: string, action: HistoryAction, entity: HistoryEntity, label = '') {
  try {
    await prisma.historyEntry.create({ data: { userId, action, entity, label: label.slice(0, 200) } });
  } catch (error) {
    console.error('History log failed:', error);
  }
}

/** "Matematika · 5A, 5B" — a readable name for an activity. */
export async function activityLabel(userId: string, subjectId: string, classIds: string[]): Promise<string> {
  try {
    const [subject, classes] = await Promise.all([
      prisma.subject.findFirst({ where: { id: subjectId, userId }, select: { name: true } }),
      prisma.schoolClass.findMany({ where: { userId, id: { in: classIds } }, select: { name: true } }),
    ]);
    return `${subject?.name ?? '?'} · ${classes.map((c) => c.name).join(', ')}`;
  } catch {
    return '';
  }
}

/** Name of a teacher, class or room, for history lines. */
export async function targetLabel(userId: string, targetType: string, targetId: string): Promise<string> {
  try {
    const where = { id: targetId, userId };
    const row =
      targetType === 'teacher'
        ? await prisma.teacher.findFirst({ where, select: { name: true } })
        : targetType === 'class'
          ? await prisma.schoolClass.findFirst({ where, select: { name: true } })
          : await prisma.room.findFirst({ where, select: { name: true } });
    return row?.name ?? '';
  } catch {
    return '';
  }
}
