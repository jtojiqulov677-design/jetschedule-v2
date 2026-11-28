'use client';

import { useState, useCallback, useMemo } from 'react';
import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MarkerToolbar, type MarkerType } from './MarkerToolbar';
import { useSchoolData } from '@/contexts/SchoolDataContext';
import { useGridZoom } from '@/hooks/useGridZoom';
import { ZoomToolbar } from '@/components/shared/ZoomToolbar';

// --- Types ---

type EntityType = 'teachers' | 'rooms' | 'classes';

type CellMark = 'forbidden' | 'unwanted' | 'mandatory' | null;

/** Key format: "entityType:entityId:dayIdx:periodIdx" */
type MarkMap = Record<string, CellMark>;

// --- ZAMIN data mapped for the grid ---
// Now uses store data instead of hardcoded ZAMIN data

const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri'] as const;
const DAY_SHORT_KEYS = ['monShort', 'tueShort', 'wedShort', 'thuShort', 'friShort'] as const;
const PERIOD_COUNT = 8; // 8 dars soati (without To'garak)

function cellKey(entityType: EntityType, entityId: string, day: number, period: number) {
  return `${entityType}:${entityId}:${day}:${period}`;
}

/** Build initial marks: Z.Zaripova (zt1) Mon all-day forbidden */
function buildInitialMarks(): MarkMap {
  const marks: MarkMap = {};
  // Z.Zaripova - Monday (day index 0) all periods forbidden
  for (let p = 0; p < PERIOD_COUNT; p++) {
    marks[cellKey('teachers', 'zt1', 0, p)] = 'forbidden';
  }
  return marks;
}

// --- Cell visuals ---

const markStyles: Record<string, { bg: string; icon: string }> = {
  forbidden: {
    bg: 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300',
    icon: '➖',
  },
  unwanted: {
    bg: 'bg-yellow-100 dark:bg-amber-900/40 text-yellow-700 dark:text-amber-300',
    icon: '⚠️',
  },
  mandatory: {
    bg: 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300',
    icon: '➕',
  },
};

// --- Component ---

export function AvailabilityGrid() {
  const t = useTranslations('constraints');
  const td = useTranslations('days');

  const storeTeachers = useSchoolData((s) => s.teachers);
  const storeRooms = useSchoolData((s) => s.rooms);
  const storeClasses = useSchoolData((s) => s.classes);

  const GRID_ENTITIES: Record<EntityType, { id: string; label: string }[]> = useMemo(() => ({
    teachers: storeTeachers.map((t) => ({ id: t.id, label: t.name })),
    rooms: storeRooms.map((r) => ({ id: r.id, label: r.name })),
    classes: storeClasses.map((c) => ({ id: c.id, label: c.name })),
  }), [storeTeachers, storeRooms, storeClasses]);

  const [activeTab, setActiveTab] = useState<EntityType>('teachers');
  const [selectedEntity, setSelectedEntity] = useState<Record<EntityType, string>>({
    teachers: storeTeachers[0]?.id ?? '',
    rooms: storeRooms[0]?.id ?? '',
    classes: storeClasses[0]?.id ?? '',
  });
  const [activeTool, setActiveTool] = useState<MarkerType>('forbidden');
  const [marks, setMarks] = useState<MarkMap>(buildInitialMarks);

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

  const currentEntityId = selectedEntity[activeTab];

  const getMark = useCallback(
    (day: number, period: number): CellMark => {
      return marks[cellKey(activeTab, currentEntityId, day, period)] ?? null;
    },
    [marks, activeTab, currentEntityId]
  );

  const applyTool = useCallback(
    (day: number, period: number) => {
      const key = cellKey(activeTab, currentEntityId, day, period);
      setMarks((prev) => {
        const next = { ...prev };
        if (activeTool === 'eraser') {
          delete next[key];
        } else {
          next[key] = activeTool;
        }
        return next;
      });
    },
    [activeTab, currentEntityId, activeTool]
  );

  const applyToolToColumn = useCallback(
    (day: number) => {
      setMarks((prev) => {
        const next = { ...prev };
        for (let p = 0; p < PERIOD_COUNT; p++) {
          const key = cellKey(activeTab, currentEntityId, day, p);
          if (activeTool === 'eraser') {
            delete next[key];
          } else {
            next[key] = activeTool;
          }
        }
        return next;
      });
    },
    [activeTab, currentEntityId, activeTool]
  );

  const applyToolToRow = useCallback(
    (period: number) => {
      setMarks((prev) => {
        const next = { ...prev };
        for (let d = 0; d < DAY_KEYS.length; d++) {
          const key = cellKey(activeTab, currentEntityId, d, period);
          if (activeTool === 'eraser') {
            delete next[key];
          } else {
            next[key] = activeTool;
          }
        }
        return next;
      });
    },
    [activeTab, currentEntityId, activeTool]
  );

  const handleEntityChange = (entityId: string | null) => {
    if (entityId) {
      setSelectedEntity((prev) => ({ ...prev, [activeTab]: entityId }));
    }
  };

  const entities = GRID_ENTITIES[activeTab];

  const tabConfig: { key: EntityType; labelKey: string }[] = [
    { key: 'teachers', labelKey: 'tabTeachers' },
    { key: 'rooms', labelKey: 'tabRooms' },
    { key: 'classes', labelKey: 'tabClasses' },
  ];

  // Scaled dimensions
  const periodColWidth = Math.round(80 * zoom / 100);
  const dayColMin = Math.round(60 * zoom / 100);
  const headerRowHeight = Math.round(40 * zoom / 100);
  const dataRowHeight = Math.round(40 * zoom / 100);

  return (
    <div
      ref={containerRef}
      className={cn(
        'space-y-4',
        isFullscreen && 'fixed inset-0 z-50 bg-background p-4 overflow-hidden flex flex-col'
      )}
    >
      {/* Entity type tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as EntityType)}
      >
        <TabsList>
          {tabConfig.map(({ key, labelKey }) => (
            <TabsTrigger key={key} value={key}>
              {t(labelKey)}
            </TabsTrigger>
          ))}
        </TabsList>

        {tabConfig.map(({ key }) => (
          <TabsContent key={key} value={key}>
            <div className={cn('space-y-4', isFullscreen && 'flex flex-col flex-1 min-h-0')}>
              {/* Controls row */}
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                {/* Entity selector */}
                <Select
                  value={selectedEntity[key]}
                  onValueChange={handleEntityChange}
                >
                  <SelectTrigger className="w-[200px]">
                    <SelectValue>{GRID_ENTITIES[key].find((e) => e.id === selectedEntity[key])?.label ?? '—'}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {GRID_ENTITIES[key].map((entity) => (
                      <SelectItem key={entity.id} value={entity.id}>
                        {entity.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Marker toolbar */}
                <MarkerToolbar
                  activeTool={activeTool}
                  onToolChange={setActiveTool}
                />

                {/* Zoom toolbar */}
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
              </div>

              {/* Grid with sticky headers */}
              <div
                className={cn(
                  'overflow-auto rounded-lg border border-border',
                  isFullscreen ? 'flex-1' : 'max-h-[70vh]'
                )}
              >
                <div
                  className="grid min-w-[480px]"
                  style={{
                    gridTemplateColumns: `${periodColWidth}px repeat(${DAY_KEYS.length}, minmax(${dayColMin}px, 1fr))`,
                    gridTemplateRows: `${headerRowHeight}px repeat(${PERIOD_COUNT}, ${dataRowHeight}px)`,
                    fontSize: `${zoom}%`,
                  }}
                >
                  {/* Top-left corner cell – sticky top+left */}
                  <div
                    className="flex items-center justify-center border-b border-r border-border bg-muted text-xs font-medium text-muted-foreground"
                    style={{ position: 'sticky', top: 0, left: 0, zIndex: 30 }}
                  >
                    {t('periodSlash')}
                  </div>

                  {/* Day column headers – sticky top */}
                  {DAY_KEYS.map((dayKey, dayIdx) => (
                    <button
                      key={dayKey}
                      type="button"
                      onClick={() => applyToolToColumn(dayIdx)}
                      className="flex items-center justify-center border-b border-r border-border bg-muted text-xs font-semibold transition-colors hover:bg-accent last:border-r-0"
                      style={{ position: 'sticky', top: 0, zIndex: 20 }}
                      title={td(dayKey)}
                    >
                      <span className="hidden sm:inline">{td(dayKey)}</span>
                      <span className="sm:hidden">{td(DAY_SHORT_KEYS[dayIdx])}</span>
                    </button>
                  ))}

                  {/* Period rows */}
                  {Array.from({ length: PERIOD_COUNT }, (_, periodIdx) => (
                    <>
                      {/* Row header - period label – sticky left */}
                      <button
                        key={`row-${periodIdx}`}
                        type="button"
                        onClick={() => applyToolToRow(periodIdx)}
                        className="flex items-center justify-center border-b border-r border-border bg-muted text-xs font-medium transition-colors hover:bg-accent last:border-b-0"
                        style={{ position: 'sticky', left: 0, zIndex: 10 }}
                      >
                        {periodIdx + 1}-{t('period')}
                      </button>

                      {/* Data cells */}
                      {DAY_KEYS.map((dayKey, dayIdx) => {
                        const mark = getMark(dayIdx, periodIdx);
                        const style = mark ? markStyles[mark] : null;

                        return (
                          <button
                            key={`${dayKey}-${periodIdx}`}
                            type="button"
                            onClick={() => applyTool(dayIdx, periodIdx)}
                            className={cn(
                              'flex items-center justify-center border-b border-r border-border text-sm transition-colors last:border-r-0',
                              style
                                ? style.bg
                                : 'bg-background hover:bg-accent/50',
                              periodIdx === PERIOD_COUNT - 1 && 'border-b-0'
                            )}
                          >
                            {style && (
                              <span className="text-base leading-none">
                                {style.icon}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </>
                  ))}
                </div>
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                <span className="font-medium">{t('legend')}:</span>
                <span className="inline-flex items-center gap-1">
                  <span className="inline-block h-3 w-3 rounded-sm bg-red-100 dark:bg-red-900/40" />
                  ➖ {t('marker_forbidden')}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="inline-block h-3 w-3 rounded-sm bg-yellow-100 dark:bg-amber-900/40" />
                  ⚠️ {t('marker_unwanted')}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="inline-block h-3 w-3 rounded-sm bg-blue-100 dark:bg-blue-900/40" />
                  ➕ {t('marker_mandatory')}
                </span>
              </div>
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
