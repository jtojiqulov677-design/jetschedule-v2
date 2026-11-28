'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { cn } from 'cn';
import {
  DndContext,
  DragOverlay,
  useDraggable,
  useDroppable,
  type DragStartEvent,
  type DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { LessonCard } from './LessonCard';
import {
  type TimetableLesson,
  CLASSES,
  TEACHERS,
  ROOMS,
  DAYS,
  PERIODS,
  getSubject,
} from './timetable-data';
import { useGridZoom } from '@/hooks/useGridZoom';
import { ZoomToolbar } from '@/components/shared/ZoomToolbar';

// ── Draggable lesson wrapper ───────────────────────────────

function DraggableLessonCard({ lesson, compact }: { lesson: TimetableLesson; compact?: boolean }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: lesson.id,
    data: { lesson },
  });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={cn(
        'h-full w-full touch-none',
        isDragging && 'opacity-30'
      )}
    >
      <LessonCard lesson={lesson} compact={compact} />
    </div>
  );
}

// ── Droppable cell wrapper ─────────────────────────────────

function DroppableCell({
  cellId,
  children,
  isValidTarget,
  isInvalidTarget,
}: {
  cellId: string;
  children: React.ReactNode;
  isValidTarget: boolean;
  isInvalidTarget: boolean;
}) {
  const { isOver, setNodeRef } = useDroppable({
    id: cellId,
  });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'bg-background p-0.5 transition-colors min-h-[68px]',
        isValidTarget && !isOver && 'bg-green-50 dark:bg-green-950/30 ring-1 ring-inset ring-green-300 dark:ring-green-700',
        isValidTarget && isOver && 'bg-green-100 dark:bg-green-900/40 ring-2 ring-inset ring-green-500',
        isInvalidTarget && 'bg-red-50 dark:bg-red-950/20 ring-1 ring-inset ring-red-300 dark:ring-red-700',
        !isValidTarget && !isInvalidTarget && !children && 'hover:bg-muted/30'
      )}
    >
      {children}
    </div>
  );
}

// ── Drag overlay card ──────────────────────────────────────

function DragOverlayCard({ lesson }: { lesson: TimetableLesson }) {
  const subject = getSubject(lesson.subjectId);
  if (!subject) return null;
  return (
    <div
      className="rounded-md border-l-[3px] p-1.5 text-xs shadow-lg bg-background/95 backdrop-blur-sm w-[120px]"
      style={{
        borderLeftColor: subject.color,
        backgroundColor: `${subject.color}20`,
      }}
    >
      <span className="font-semibold" style={{ color: subject.color }}>
        {subject.short}
      </span>
    </div>
  );
}

// ── Main grid component ────────────────────────────────────

interface TimetableGridProps {
  lessons: TimetableLesson[];
  viewMode: string;
  onViewModeChange: (mode: string) => void;
  selectedEntity: string;
  onEntityChange: (id: string) => void;
  onMoveLessons: (lessonId: string, toDay: number, toPeriod: number) => void;
}

export function TimetableGrid({
  lessons,
  viewMode,
  onViewModeChange,
  selectedEntity,
  onEntityChange,
  onMoveLessons,
}: TimetableGridProps) {
  const t = useTranslations('timetable');
  const td = useTranslations('days');

  const dayKeys = DAYS;
  const [activeLesson, setActiveLesson] = React.useState<TimetableLesson | null>(null);

  const {
    zoom,
    isFullscreen,
    containerRef,
    zoomIn,
    zoomOut,
    resetZoom,
    toggleFullscreen,
    canZoomIn,
    canZoomOut,
  } = useGridZoom();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    })
  );

  // Filter lessons based on view mode and entity
  const filteredLessons = React.useMemo(() => {
    if (!selectedEntity) return [];
    switch (viewMode) {
      case 'class':
        return lessons.filter((l) => l.classId === selectedEntity);
      case 'teacher':
        return lessons.filter((l) => l.teacherIds.includes(selectedEntity));
      case 'room':
        return lessons.filter((l) => l.roomId === selectedEntity);
      default:
        return lessons;
    }
  }, [lessons, viewMode, selectedEntity]);

  // Build a lookup: `${day}-${period}` → lesson(s) (array for parallel groups)
  const grid = React.useMemo(() => {
    const map = new Map<string, TimetableLesson[]>();
    filteredLessons.forEach((l) => {
      const key = `${l.day}-${l.period}`;
      const existing = map.get(key) ?? [];
      existing.push(l);
      map.set(key, existing);
    });
    return map;
  }, [filteredLessons]);

  // Determine valid/invalid targets during drag
  const { validCells, invalidCells } = React.useMemo(() => {
    if (!activeLesson) return { validCells: new Set<string>(), invalidCells: new Set<string>() };

    const valid = new Set<string>();
    const invalid = new Set<string>();

    for (let d = 0; d < dayKeys.length; d++) {
      for (let p = 0; p < PERIODS.length; p++) {
        const cellKey = `${d}-${p}`;
        const existing = grid.get(cellKey);

        // Can't drop on itself
        if (existing?.some((e) => e.id === activeLesson.id)) continue;

        // Check if this slot would create a teacher conflict (any shared teacher, same day+period in ALL lessons)
        const wouldConflict = lessons.some(
          (l) =>
            l.id !== activeLesson.id &&
            l.teacherIds.some((tid) => activeLesson.teacherIds.includes(tid)) &&
            l.day === d &&
            l.period === p &&
            (viewMode !== 'class' || l.classId !== selectedEntity)
        );

        if (wouldConflict) {
          invalid.add(cellKey);
        } else {
          valid.add(cellKey);
        }
      }
    }

    return { validCells: valid, invalidCells: invalid };
  }, [activeLesson, grid, lessons, dayKeys, viewMode, selectedEntity]);

  // Entity options based on view mode
  const entities = React.useMemo(() => {
    switch (viewMode) {
      case 'class':
        return CLASSES.map((c) => ({ value: c.id, label: c.name }));
      case 'teacher':
        return TEACHERS.map((te) => ({ value: te.id, label: te.name }));
      case 'room':
        return ROOMS.map((r) => ({ value: r.id, label: r.name }));
      default:
        return [];
    }
  }, [viewMode]);

  function handleDragStart(event: DragStartEvent) {
    const lesson = (event.active.data.current as { lesson: TimetableLesson })?.lesson;
    if (lesson) {
      setActiveLesson(lesson);
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveLesson(null);

    if (!over) return;

    const draggedLesson = (active.data.current as { lesson: TimetableLesson })?.lesson;
    if (!draggedLesson) return;

    const cellId = over.id as string;
    const [dayStr, periodStr] = cellId.split('-');
    const toDay = parseInt(dayStr, 10);
    const toPeriod = parseInt(periodStr, 10);

    // Don't move to same position
    if (draggedLesson.day === toDay && draggedLesson.period === toPeriod) return;

    onMoveLessons(draggedLesson.id, toDay, toPeriod);
  }

  // Scaled dimensions
  const periodColWidth = Math.round(72 * zoom / 100);
  const dayColMin = Math.round(80 * zoom / 100);
  const headerRowHeight = Math.round(40 * zoom / 100);
  const dataRowMin = Math.round(60 * zoom / 100);

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div
        ref={containerRef}
        className={cn(
          'flex flex-col gap-3',
          isFullscreen && 'fixed inset-0 z-50 bg-background p-4 overflow-hidden'
        )}
      >
        {/* View switcher + entity selector + zoom controls */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Tabs value={viewMode} onValueChange={onViewModeChange}>
            <TabsList>
              <TabsTrigger value="class">{t('classView')}</TabsTrigger>
              <TabsTrigger value="teacher">{t('teacherView')}</TabsTrigger>
              <TabsTrigger value="room">{t('roomView')}</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex items-center gap-2">
            <ZoomToolbar
              zoom={zoom}
              canZoomIn={canZoomIn}
              canZoomOut={canZoomOut}
              isFullscreen={isFullscreen}
              onZoomIn={zoomIn}
              onZoomOut={zoomOut}
              onResetZoom={resetZoom}
              onToggleFullscreen={toggleFullscreen}
            />

            <Select value={selectedEntity} onValueChange={(val) => val && onEntityChange(val)}>
              <SelectTrigger className="w-full sm:w-44">
                <SelectValue>{entities.find((e) => e.value === selectedEntity)?.label ?? '—'}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {entities.map((e) => (
                  <SelectItem key={e.value} value={e.value}>
                    {e.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Drag hint */}
        {activeLesson && (
          <div className="text-xs text-muted-foreground animate-in fade-in duration-200">
            💡 {t('dragHint')}
          </div>
        )}

        {/* Grid with sticky headers in scrollable container */}
        <div
          className={cn(
            'overflow-auto rounded-lg border border-border',
            isFullscreen ? 'flex-1' : 'max-h-[70vh]'
          )}
        >
          <div
            className="grid gap-px bg-muted/60"
            style={{
              gridTemplateColumns: `${periodColWidth}px repeat(${dayKeys.length}, minmax(${dayColMin}px, 1fr))`,
              gridTemplateRows: `${headerRowHeight}px repeat(${PERIODS.length}, minmax(${dataRowMin}px, 1fr))`,
              fontSize: `${zoom}%`,
            }}
          >
            {/* Top-left corner – sticky top+left */}
            <div
              className="bg-muted flex items-center justify-center text-xs font-medium text-muted-foreground"
              style={{ position: 'sticky', top: 0, left: 0, zIndex: 30 }}
            >
              {t('time')}
            </div>

            {/* Day headers – sticky top */}
            {dayKeys.map((dk) => (
              <div
                key={dk}
                className="bg-muted flex items-center justify-center text-xs font-semibold"
                style={{ position: 'sticky', top: 0, zIndex: 20 }}
              >
                {td(dk)}
              </div>
            ))}

            {/* Period rows */}
            {PERIODS.map((period, pIdx) => (
              <React.Fragment key={period}>
                {/* Period label – sticky left */}
                <div
                  className="bg-muted flex items-center justify-center text-xs font-medium text-muted-foreground border-r border-muted/40"
                  style={{ position: 'sticky', left: 0, zIndex: 10 }}
                >
                  {period}
                </div>

                {/* Cells for each day */}
                {dayKeys.map((_, dIdx) => {
                  const cellKey = `${dIdx}-${pIdx}`;
                  const cellLessons = grid.get(cellKey) ?? [];
                  const isValid = validCells.has(cellKey);
                  const isInvalid = invalidCells.has(cellKey);
                  const isParallel = cellLessons.length > 1;

                  return (
                    <DroppableCell
                      key={cellKey}
                      cellId={cellKey}
                      isValidTarget={!!activeLesson && isValid}
                      isInvalidTarget={!!activeLesson && isInvalid}
                    >
                      {cellLessons.length > 0 ? (
                        isParallel ? (
                          // Stacked/split display for parallel groups
                          <div className="flex flex-col gap-px h-full">
                            {cellLessons.map((lesson) => (
                              <div key={lesson.id} className="flex-1 min-h-0">
                                <DraggableLessonCard lesson={lesson} compact />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <DraggableLessonCard lesson={cellLessons[0]} />
                        )
                      ) : !activeLesson ? (
                        <div className="flex h-full items-center justify-center text-[10px] text-muted-foreground/40">
                          {t('empty')}
                        </div>
                      ) : null}
                    </DroppableCell>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* Drag overlay */}
      <DragOverlay dropAnimation={null}>
        {activeLesson ? <DragOverlayCard lesson={activeLesson} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
