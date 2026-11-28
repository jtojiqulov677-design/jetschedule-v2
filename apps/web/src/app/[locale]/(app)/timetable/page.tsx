'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Calendar, Undo2, Redo2, LayoutGrid, Table2, Share2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TimetableGrid } from '@/components/timetable/TimetableGrid';
import { MasterView } from '@/components/timetable/MasterView';
import { GeneratorPanel, type UnplacedLesson } from '@/components/timetable/GeneratorPanel';
import { DiagnosticsPanel } from '@/components/timetable/DiagnosticsPanel';
import {
  generateAllMockLessons,
  generateShuffledVariant,
  type TimetableLesson,
  CLASSES,
  TEACHERS,
  ROOMS,
} from '@/components/timetable/timetable-data';
import { VersionHistory } from '@/components/timetable/VersionHistory';
import { useUndoRedo } from '@/hooks/useUndoRedo';
import Link from 'next/link';
import { useParams } from 'next/navigation';

type PageView = 'individual' | 'master';

export default function TimetablePage() {
  const t = useTranslations('timetable');
  const tn = useTranslations('nav');
  const params = useParams();
  const locale = params.locale as string;

  const {
    state: lessons,
    push: pushLessons,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useUndoRedo<TimetableLesson[]>(generateAllMockLessons());

  const [pageView, setPageView] = React.useState<PageView>('individual');
  const [viewMode, setViewMode] = React.useState('class');
  const [selectedEntity, setSelectedEntity] = React.useState('c1'); // 5A
  const [genCount, setGenCount] = React.useState(0);
  const [unplacedLessons, setUnplacedLessons] = React.useState<UnplacedLesson[]>([]);

  // Handle version restore — load a different shuffled variant for the version
  const handleVersionRestore = React.useCallback(
    (versionId: number) => {
      const newLessons = versionId === 5
        ? generateAllMockLessons()
        : generateShuffledVariant(versionId);
      pushLessons(newLessons);
    },
    [pushLessons]
  );

  // When generation completes, shuffle the timetable with a new seed
  const handleGenerationComplete = React.useCallback(
    (_strategy: string) => {
      setGenCount((prev) => prev + 1);
      const newLessons = generateShuffledVariant(Date.now());
      pushLessons(newLessons);

      // Generate sample unplaced lessons from classes that have fewer lessons
      // In a real system, the generator would return these
      const sampleUnplaced: UnplacedLesson[] = [
        {
          subjectId: 'zs18',
          classId: 'zc17',
          teacherIds: ['zt21'],
          roomId: 'zr5',
          reason: t('labBusy'),
        },
        {
          subjectId: 'zs19',
          classId: 'zc21',
          teacherIds: ['zt24'],
          roomId: 'zr5',
          reason: t('maxHoursExceeded'),
        },
      ];
      setUnplacedLessons(sampleUnplaced);
    },
    [pushLessons, t]
  );

  // Handle manual placement of an unplaced lesson
  const handleManualPlace = React.useCallback(
    (lesson: UnplacedLesson, day: number, period: number) => {
      const newLesson: TimetableLesson = {
        id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        subjectId: lesson.subjectId,
        teacherIds: lesson.teacherIds,
        roomId: lesson.roomId,
        classId: lesson.classId,
        day,
        period,
      };
      pushLessons([...lessons, newLesson]);
      // Remove the placed lesson from unplaced list
      setUnplacedLessons((prev) =>
        prev.filter(
          (u) =>
            !(u.subjectId === lesson.subjectId && u.classId === lesson.classId)
        )
      );
    },
    [lessons, pushLessons]
  );

  // When view mode changes, pick first entity of that type
  const handleViewModeChange = React.useCallback(
    (mode: string) => {
      setViewMode(mode);
      switch (mode) {
        case 'class':
          setSelectedEntity(CLASSES[0]?.id ?? '');
          break;
        case 'teacher':
          setSelectedEntity(TEACHERS[0]?.id ?? '');
          break;
        case 'room':
          setSelectedEntity(ROOMS[0]?.id ?? '');
          break;
      }
    },
    []
  );

  // Handle lesson move (or swap)
  const handleMoveLessons = React.useCallback(
    (lessonId: string, toDay: number, toPeriod: number) => {
      const draggedIdx = lessons.findIndex((l) => l.id === lessonId);
      if (draggedIdx === -1) return;

      const dragged = lessons[draggedIdx];
      const targetIdx = lessons.findIndex(
        (l) =>
          l.day === toDay &&
          l.period === toPeriod &&
          l.classId === dragged.classId
      );

      const newLessons = [...lessons];

      if (targetIdx !== -1) {
        newLessons[targetIdx] = {
          ...lessons[targetIdx],
          day: dragged.day,
          period: dragged.period,
        };
      }

      newLessons[draggedIdx] = {
        ...dragged,
        day: toDay,
        period: toPeriod,
      };

      pushLessons(newLessons);
    },
    [lessons, pushLessons]
  );

  // Switch from master to individual view for a class
  const handleSelectClassFromMaster = React.useCallback(
    (classId: string) => {
      setPageView('individual');
      setViewMode('class');
      setSelectedEntity(classId);
    },
    []
  );

  // Keyboard shortcuts for undo/redo
  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        if (e.shiftKey) {
          e.preventDefault();
          redo();
        } else {
          e.preventDefault();
          undo();
        }
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'y') {
        e.preventDefault();
        redo();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Calendar className="size-8 text-indigo-600" />
          <div>
            <h1 className="text-2xl font-bold">{tn('timetable')}</h1>
            <p className="text-sm text-muted-foreground">
              {lessons.length} {t('activities').toLowerCase()}
            </p>
          </div>
        </div>

        {/* Toolbar: view toggle + undo/redo */}
        <div className="flex items-center gap-2">
          {/* Page view toggle */}
          <div className="flex items-center rounded-lg border bg-muted/40 p-0.5">
            <Button
              variant={pageView === 'individual' ? 'secondary' : 'ghost'}
              size="sm"
              className="h-7 gap-1.5 text-xs"
              onClick={() => setPageView('individual')}
            >
              <Table2 className="size-3.5" />
              {t('classView').split(' ')[0]}
            </Button>
            <Button
              variant={pageView === 'master' ? 'secondary' : 'ghost'}
              size="sm"
              className="h-7 gap-1.5 text-xs"
              onClick={() => setPageView('master')}
            >
              <LayoutGrid className="size-3.5" />
              {t('masterView')}
            </Button>
          </div>

          {/* Undo / Redo */}
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="size-7"
              disabled={!canUndo}
              onClick={undo}
              title={t('undo')}
            >
              <Undo2 className="size-3.5" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-7"
              disabled={!canRedo}
              onClick={redo}
              title={t('redo')}
            >
              <Redo2 className="size-3.5" />
            </Button>
          </div>

          {/* Publish button */}
          <Link href={`/${locale}/timetable/publish`}>
            <Button variant="outline" size="sm" className="h-7 gap-1.5 text-xs">
              <Share2 className="size-3.5" />
              {t('publish')}
            </Button>
          </Link>

          <Badge variant="outline" className="text-sm">
            {t('draft')}
          </Badge>
        </div>
      </div>

      {/* Main 2-section layout */}
      <div className="flex flex-col gap-6 xl:flex-row">
        {/* Section 1: Timetable Grid or Master View */}
        <div className="flex-1 min-w-0">
          {pageView === 'individual' ? (
            <TimetableGrid
              lessons={lessons}
              viewMode={viewMode}
              onViewModeChange={handleViewModeChange}
              selectedEntity={selectedEntity}
              onEntityChange={setSelectedEntity}
              onMoveLessons={handleMoveLessons}
            />
          ) : (
            <MasterView
              lessons={lessons}
              onSelectClass={handleSelectClassFromMaster}
            />
          )}
        </div>

        {/* Section 2: Generator Panel (right sidebar) */}
        <div className="w-full xl:w-72 xl:shrink-0 space-y-4">
          <div className="rounded-lg border bg-card p-3">
            <h2 className="text-sm font-semibold mb-3">{t('generate')}</h2>
            <GeneratorPanel
              onGenerationComplete={handleGenerationComplete}
              unplacedLessons={unplacedLessons}
              onManualPlace={handleManualPlace}
            />
          </div>
          <DiagnosticsPanel lessons={lessons} />
          <VersionHistory onRestore={handleVersionRestore} />
        </div>
      </div>
    </div>
  );
}
