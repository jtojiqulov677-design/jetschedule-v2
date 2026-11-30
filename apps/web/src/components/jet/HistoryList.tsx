'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import {
  Bell, BookOpen, BookOpenCheck, Calendar, DoorOpen, KeyRound, School, Settings, ShieldAlert, Users,
} from 'lucide-react';
import { formatDate } from '@/lib/format';

export interface HistoryEntry {
  id: string;
  action: string;
  entity: string;
  label: string;
  createdAt: string;
}

const ICONS: Record<string, React.ElementType> = {
  teacher: Users, subject: BookOpen, class: School, room: DoorOpen, bell: Bell, activity: BookOpenCheck,
  availability: ShieldAlert, limits: ShieldAlert, rules: ShieldAlert, profile: Settings, timetable: Calendar, account: KeyRound,
};
const TONE: Record<string, string> = {
  create: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  delete: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  generate: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300',
  save: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300',
};
export const HISTORY_ENTITIES = [
  'teacher', 'subject', 'class', 'room', 'bell', 'activity', 'availability', 'limits', 'rules', 'profile', 'timetable', 'account',
] as const;
const ACTIONS = ['create', 'update', 'delete', 'generate', 'save', 'import', 'merge'];

export function HistoryList({ entries, locale, showDate = true }: { entries: HistoryEntry[]; locale: string; showDate?: boolean }) {
  const tj = useTranslations('jet');

  return (
    <ul className="space-y-1">
      {entries.map((e) => {
        const Icon = ICONS[e.entity] ?? Settings;
        const known = (HISTORY_ENTITIES as readonly string[]).includes(e.entity);
        return (
          <li key={e.id} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted/50">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted">
              <Icon className="size-4 text-muted-foreground" />
            </div>
            <div className="min-w-0 flex-1 text-sm">
              <span className="font-medium">{known ? tj(`ent_${e.entity}`) : e.entity}</span>
              {e.label && <span className="text-muted-foreground"> — {e.label}</span>}
            </div>
            <span className={`shrink-0 rounded px-1.5 py-0.5 text-xs ${TONE[e.action] ?? 'bg-muted text-muted-foreground'}`}>
              {ACTIONS.includes(e.action) ? tj(`act_${e.action}`) : e.action}
            </span>
            <span className="w-28 shrink-0 text-right text-xs text-muted-foreground">
              {formatDate(e.createdAt, locale, showDate ? 'datetime' : 'time')}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
