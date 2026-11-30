// Deleting a teacher, subject, class or room also has to tidy up everything
// that refers to it, so the curriculum and the constraints never point at
// something that no longer exists. Each function runs as one transaction and
// returns how many activities were changed or removed.

import { prisma } from '@/lib/prisma';

export async function removeTeacher(userId: string, id: string): Promise<number> {
  const acts = await prisma.activity.findMany({
    where: { userId, teacherIds: { has: id } },
    select: { id: true, teacherIds: true },
  });
  await prisma.$transaction([
    ...acts.map((a) =>
      prisma.activity.update({ where: { id: a.id }, data: { teacherIds: { set: a.teacherIds.filter((x) => x !== id) } } })
    ),
    prisma.constraint.deleteMany({ where: { userId, targetType: 'teacher', targetId: id } }),
    prisma.schoolClass.updateMany({ where: { userId, teacherId: id }, data: { teacherId: null } }),
    prisma.teacher.deleteMany({ where: { id, userId } }),
  ]);
  return acts.length;
}

export async function removeSubject(userId: string, id: string): Promise<number> {
  const teachers = await prisma.teacher.findMany({
    where: { userId, subjects: { has: id } },
    select: { id: true, subjects: true },
  });
  const [deleted] = await prisma.$transaction([
    prisma.activity.deleteMany({ where: { userId, subjectId: id } }),
    ...teachers.map((t) =>
      prisma.teacher.update({ where: { id: t.id }, data: { subjects: { set: t.subjects.filter((x) => x !== id) } } })
    ),
    prisma.subject.deleteMany({ where: { id, userId } }),
  ]);
  return deleted.count;
}

export async function removeClass(userId: string, id: string): Promise<number> {
  const acts = await prisma.activity.findMany({
    where: { userId, classIds: { has: id } },
    select: { id: true, classIds: true },
  });
  const only = acts.filter((a) => a.classIds.length === 1).map((a) => a.id);
  const shared = acts.filter((a) => a.classIds.length > 1);
  await prisma.$transaction([
    prisma.activity.deleteMany({ where: { userId, id: { in: only } } }),
    ...shared.map((a) =>
      prisma.activity.update({ where: { id: a.id }, data: { classIds: { set: a.classIds.filter((x) => x !== id) } } })
    ),
    prisma.constraint.deleteMany({ where: { userId, targetType: 'class', targetId: id } }),
    prisma.schoolClass.deleteMany({ where: { id, userId } }),
  ]);
  return acts.length;
}

export async function removeRoom(userId: string, id: string): Promise<number> {
  const [updated] = await prisma.$transaction([
    prisma.activity.updateMany({ where: { userId, roomId: id }, data: { roomId: null } }),
    prisma.constraint.deleteMany({ where: { userId, targetType: 'room', targetId: id } }),
    prisma.room.deleteMany({ where: { id, userId } }),
  ]);
  return updated.count;
}
