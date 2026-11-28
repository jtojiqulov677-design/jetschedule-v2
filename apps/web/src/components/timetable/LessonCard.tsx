'use client';

import * as React from 'react';
import { Pin, Users } from 'lucide-react';
import { cn } from 'cn';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  PopoverHeader,
  PopoverTitle,
  PopoverDescription,
} from '@/components/ui/popover';
import {
  type TimetableLesson,
  getSubject,
  getTeacherNames,
  getRoom,
} from './timetable-data';

interface LessonCardProps {
  lesson: TimetableLesson;
  compact?: boolean; // used when multiple parallel cards share a cell
}

export function LessonCard({ lesson, compact = false }: LessonCardProps) {
  const subject = getSubject(lesson.subjectId);
  const room = getRoom(lesson.roomId);
  const isTeamTeach = lesson.teacherIds.length > 1;

  if (!subject) return null;

  const teacherShort = getTeacherNames(lesson.teacherIds, true);
  const teacherFull = getTeacherNames(lesson.teacherIds, false);

  return (
    <Popover>
      <PopoverTrigger
        className={cn(
          'group/lesson relative flex h-full w-full cursor-pointer flex-col justify-between rounded-md border-l-[3px] text-left leading-tight transition-shadow hover:shadow-md',
          compact ? 'p-0.5 text-[9px] sm:text-[10px]' : 'p-1 text-[11px] sm:p-1.5 sm:text-xs',
          lesson.conflict && 'ring-2 ring-red-500/60'
        )}
        style={{
          borderLeftColor: subject.color,
          backgroundColor: `${subject.color}15`,
        }}
      >
        {/* Subject */}
        <span className="font-semibold truncate" style={{ color: subject.color }}>
          {subject.short}
          {lesson.levelGroupLabel && (
            <span className="ml-0.5 text-[8px] opacity-70">({lesson.levelGroupLabel.slice(0, 3)})</span>
          )}
        </span>
        {/* Teacher(s) */}
        <span className="truncate text-muted-foreground flex items-center gap-0.5">
          {isTeamTeach && <Users className="size-2.5 shrink-0" />}
          {teacherShort}
        </span>
        {/* Room */}
        {!compact && (
          <span className="truncate text-muted-foreground/70">
            {room?.short ?? '—'}
          </span>
        )}
        {/* Pin icon */}
        {lesson.pinned && (
          <Pin className="absolute top-0.5 right-0.5 size-2.5 rotate-45 text-muted-foreground/50 sm:size-3" />
        )}
      </PopoverTrigger>

      <PopoverContent className="w-56" side="right" sideOffset={8}>
        <PopoverHeader>
          <div className="flex items-center gap-2">
            <span
              className="size-3 rounded-full shrink-0"
              style={{ backgroundColor: subject.color }}
            />
            <PopoverTitle>{subject.name}</PopoverTitle>
          </div>
          <PopoverDescription>
            {teacherFull} · {room?.name ?? '—'}
          </PopoverDescription>
        </PopoverHeader>
        {isTeamTeach && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Users className="size-3" />
            <span>Jamoaviy dars ({lesson.teacherIds.length} o&apos;qituvchi)</span>
          </div>
        )}
        {lesson.levelGroupLabel && (
          <div className="text-xs text-muted-foreground">
            📊 Daraja guruhi: {lesson.levelGroupLabel}
          </div>
        )}
        {lesson.pinned && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Pin className="size-3 rotate-45" />
            <span>Mahkamlangan</span>
          </div>
        )}
        {lesson.conflict && (
          <div className="text-xs font-medium text-red-600">
            ⚠ Konflikt mavjud
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
