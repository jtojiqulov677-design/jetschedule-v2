'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Code2,
  Globe,
  GlobeLock,
  Copy,
  Check,
  Printer,
  Palette,
  ArrowLeft,
  School,
  Clock,
  Eye,
  Upload,
} from 'lucide-react';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import {
  PrintTimetable,
  type TemplateConfig,
  DEFAULT_TEMPLATE_CONFIG,
} from '@/components/timetable/PrintTimetable';
import {
  generateAllMockLessons,
  CLASSES,
  TEACHERS,
  ROOMS,
} from '@/components/timetable/timetable-data';
import Link from 'next/link';

// ── Color presets ───────────────────────────────────────────

const COLOR_PRESETS = [
  { key: 'presetClassicBlue', primary: '#1a56a0', accent: '#c8992e' },
  { key: 'presetForestGreen', primary: '#166534', accent: '#ca8a04' },
  { key: 'presetRoyalPurple', primary: '#6b21a8', accent: '#d97706' },
  { key: 'presetModernGray', primary: '#374151', accent: '#6366f1' },
] as const;

// ── Simple QR placeholder SVG ──────────────────────────────

function QRPlaceholder({ size = 120 }: { size?: number }) {
  const cells = 11;
  const cellSize = size / cells;
  const pattern = React.useMemo(() => {
    const grid: boolean[][] = [];
    for (let r = 0; r < cells; r++) {
      grid[r] = [];
      for (let c = 0; c < cells; c++) {
        const isTopLeft = r < 3 && c < 3;
        const isTopRight = r < 3 && c >= cells - 3;
        const isBottomLeft = r >= cells - 3 && c < 3;
        if (isTopLeft || isTopRight || isBottomLeft) {
          grid[r][c] = true;
        } else {
          grid[r][c] = Math.random() > 0.5;
        }
      }
    }
    return grid;
  }, []);

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="border rounded">
      <rect width={size} height={size} fill="white" />
      {pattern.map((row, r) =>
        row.map((filled, c) =>
          filled ? (
            <rect
              key={`${r}-${c}`}
              x={c * cellSize}
              y={r * cellSize}
              width={cellSize}
              height={cellSize}
              fill="#000"
            />
          ) : null
        )
      )}
    </svg>
  );
}

// ── Toggle/checkbox component (no Switch in shadcn) ─────────

function ToggleInput({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex items-center gap-2 cursor-pointer select-none">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors',
          checked ? 'bg-indigo-600' : 'bg-gray-200 dark:bg-gray-700'
        )}
      >
        <span
          className={cn(
            'pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform',
            checked ? 'translate-x-4' : 'translate-x-0'
          )}
        />
      </button>
      <span className="text-xs">{label}</span>
    </label>
  );
}

// ── Main page component ─────────────────────────────────────

export default function PublishPage() {
  const t = useTranslations('export');
  const tp = useTranslations('printDesign');

  const lessons = React.useMemo(() => generateAllMockLessons(), []);

  // Export options
  const [exportType, setExportType] = React.useState('pdf');
  const [filterBy, setFilterBy] = React.useState<'class' | 'teacher' | 'room'>('class');
  const [entityId, setEntityId] = React.useState('c1');
  const [orientation, setOrientation] = React.useState<'landscape' | 'portrait'>('landscape');
  const [classesPerPage, setClassesPerPage] = React.useState<1 | 2 | 4>(1);

  // Template config state
  const [config, setConfig] = React.useState<TemplateConfig>(DEFAULT_TEMPLATE_CONFIG);

  // Publish state
  const [published, setPublished] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  const publicUrl = 'https://app.jetschedule.uz/public/t/abc123';
  const embedCode = `<iframe src="${publicUrl}" width="100%" height="600" frameborder="0"></iframe>`;

  // Which settings panel is open
  const [settingsTab, setSettingsTab] = React.useState<'branding' | 'colors' | 'bell' | 'content'>('branding');

  // Entity options
  const entities = React.useMemo(() => {
    switch (filterBy) {
      case 'class':
        return [
          { value: 'all', label: t('allClasses') },
          ...CLASSES.map((c) => ({ value: c.id, label: c.name })),
        ];
      case 'teacher':
        return [
          { value: 'all', label: t('allTeachers') },
          ...TEACHERS.map((te) => ({ value: te.id, label: te.name })),
        ];
      case 'room':
        return ROOMS.map((r) => ({ value: r.id, label: r.name }));
      default:
        return [];
    }
  }, [filterBy, t]);

  // On filter change, pick first entity
  React.useEffect(() => {
    switch (filterBy) {
      case 'class':
        setEntityId('c1');
        break;
      case 'teacher':
        setEntityId('t1');
        break;
      case 'room':
        setEntityId('r1');
        break;
    }
  }, [filterBy]);

  const handleCopy = () => {
    navigator.clipboard.writeText(publicUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    alert(`${exportType.toUpperCase()} export triggered for ${entityId}`);
  };

  // Config updaters
  const updateSchool = (key: keyof TemplateConfig['school'], value: string) => {
    setConfig((prev) => ({
      ...prev,
      school: { ...prev.school, [key]: value },
    }));
  };

  const updateColors = (key: keyof TemplateConfig['colors'], value: string) => {
    setConfig((prev) => ({
      ...prev,
      colors: { ...prev.colors, [key]: value },
    }));
  };

  const updateBell = (key: keyof TemplateConfig['bellSchedule'], value: number | string | boolean) => {
    setConfig((prev) => ({
      ...prev,
      bellSchedule: { ...prev.bellSchedule, [key]: value },
    }));
  };

  const updateDisplay = (key: keyof TemplateConfig['display'], value: boolean) => {
    setConfig((prev) => ({
      ...prev,
      display: { ...prev.display, [key]: value },
    }));
  };

  const applyPreset = (preset: (typeof COLOR_PRESETS)[number]) => {
    setConfig((prev) => ({
      ...prev,
      colors: { primary: preset.primary, accent: preset.accent },
    }));
  };

  return (
    <div className="space-y-6 overflow-hidden min-w-0">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link href="../timetable">
            <Button variant="outline" size="sm" className="no-print">
              <ArrowLeft className="size-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">{t('title')}</h1>
            <p className="text-sm text-muted-foreground">
              {lessons.length} darslar
            </p>
          </div>
        </div>
        <Badge variant={published ? 'default' : 'outline'} className="w-fit text-sm">
          {published ? (
            <><Globe className="size-3.5 mr-1" /> {t('publish')}</>
          ) : (
            <><GlobeLock className="size-3.5 mr-1" /> Draft</>
          )}
        </Badge>
      </div>

      {/* Main Grid */}
      <div className="flex flex-col gap-6 xl:flex-row">
        {/* ═══ Left column: Settings ═══ */}
        <div className="w-full xl:w-96 xl:shrink-0 space-y-4 no-print">

          {/* Export + Filter card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">{t('title')}</CardTitle>
              <CardDescription className="text-xs">PDF, Excel, HTML</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Tabs value={exportType} onValueChange={setExportType}>
                <TabsList className="w-full">
                  <TabsTrigger value="pdf" className="flex-1 gap-1 text-xs">
                    <FileText className="size-3" /> PDF
                  </TabsTrigger>
                  <TabsTrigger value="excel" className="flex-1 gap-1 text-xs">
                    <FileSpreadsheet className="size-3" /> Excel
                  </TabsTrigger>
                  <TabsTrigger value="html" className="flex-1 gap-1 text-xs">
                    <Code2 className="size-3" /> HTML
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              {/* Filter */}
              <div className="flex gap-1">
                {(['class', 'teacher', 'room'] as const).map((f) => (
                  <Button
                    key={f}
                    variant={filterBy === f ? 'default' : 'outline'}
                    size="sm"
                    className="flex-1 text-xs h-7"
                    onClick={() => setFilterBy(f)}
                  >
                    {f === 'class' ? t('byClass') : f === 'teacher' ? t('byTeacher') : t('byRoom')}
                  </Button>
                ))}
              </div>

              {/* Entity selector */}
              <Select value={entityId} onValueChange={(v) => v && setEntityId(v)}>
                <SelectTrigger className="w-full h-8 text-sm">
                  <SelectValue>
                    {entities.find((e) => e.value === entityId)?.label ?? entityId}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {entities.map((e) => (
                    <SelectItem key={e.value} value={e.value}>
                      {e.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Orientation */}
              <Select value={orientation} onValueChange={(v) => setOrientation(v as 'landscape' | 'portrait')}>
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue>{orientation === 'landscape' ? t('landscape') : t('portrait')}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="landscape">{t('landscape')}</SelectItem>
                  <SelectItem value="portrait">{t('portrait')}</SelectItem>
                </SelectContent>
              </Select>

              {/* Classes per page */}
              <div className="space-y-1">
                <Label className="text-xs">{tp('classesPerPage')}</Label>
                <Select
                  value={String(classesPerPage)}
                  onValueChange={(v) => setClassesPerPage(Number(v) as 1 | 2 | 4)}
                >
                  <SelectTrigger className="h-8 text-sm">
                    <SelectValue>
                      {classesPerPage === 1
                        ? tp('onePerPage')
                        : classesPerPage === 2
                          ? tp('twoPerPage')
                          : tp('fourPerPage')}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">{tp('onePerPage')}</SelectItem>
                    <SelectItem value="2">{tp('twoPerPage')}</SelectItem>
                    <SelectItem value="4">{tp('fourPerPage')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white" onClick={handleDownload}>
                <Download className="size-4 mr-1.5" />
                {exportType === 'pdf' ? t('exportPdf') : exportType === 'excel' ? t('exportExcel') : t('exportHtml')}
              </Button>
            </CardContent>
          </Card>

          {/* ═══ Template Designer Card ═══ */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Palette className="size-4" />
                {tp('customize')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Settings tabs */}
              <div className="grid grid-cols-4 gap-1">
                {([
                  { key: 'branding' as const, icon: School, label: tp('schoolBranding') },
                  { key: 'colors' as const, icon: Palette, label: tp('colors') },
                  { key: 'bell' as const, icon: Clock, label: tp('bellSchedule') },
                  { key: 'content' as const, icon: Eye, label: tp('cellContent') },
                ]).map(({ key, icon: Icon, label }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSettingsTab(key)}
                    className={cn(
                      'flex flex-col items-center gap-1 rounded-lg border p-2 text-[10px] transition-all',
                      settingsTab === key
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/30 ring-1 ring-indigo-500/30'
                        : 'border-muted hover:border-foreground/20'
                    )}
                  >
                    <Icon className="size-3.5" />
                    <span className="font-medium leading-tight text-center">{label}</span>
                  </button>
                ))}
              </div>

              <Separator />

              {/* ── Branding ── */}
              {settingsTab === 'branding' && (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs">{tp('schoolName')}</Label>
                    <Input
                      value={config.school.name}
                      onChange={(e) => updateSchool('name', e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{tp('subtitle')}</Label>
                    <Input
                      value={config.school.subtitle}
                      onChange={(e) => updateSchool('subtitle', e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{tp('schoolPhone')}</Label>
                    <Input
                      value={config.school.phone}
                      onChange={(e) => updateSchool('phone', e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{tp('schoolAddress')}</Label>
                    <Input
                      value={config.school.address}
                      onChange={(e) => updateSchool('address', e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{tp('schoolEmail')}</Label>
                    <Input
                      value={config.school.email}
                      onChange={(e) => updateSchool('email', e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{tp('schoolLogo')}</Label>
                    <div className="flex items-center gap-2">
                      <div
                        className="shrink-0 w-10 h-10 rounded-lg border flex items-center justify-center bg-muted/50"
                        style={{ color: config.colors.primary }}
                      >
                        <School className="size-5" />
                      </div>
                      <Button variant="outline" size="sm" className="text-xs gap-1">
                        <Upload className="size-3" />
                        {tp('uploadLogo')}
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* ── Colors ── */}
              {settingsTab === 'colors' && (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs">{tp('primaryColor')}</Label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={config.colors.primary}
                        onChange={(e) => updateColors('primary', e.target.value)}
                        className="h-8 w-10 rounded border cursor-pointer"
                      />
                      <Input
                        value={config.colors.primary}
                        onChange={(e) => updateColors('primary', e.target.value)}
                        className="font-mono text-xs"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{tp('accentColor')}</Label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={config.colors.accent}
                        onChange={(e) => updateColors('accent', e.target.value)}
                        className="h-8 w-10 rounded border cursor-pointer"
                      />
                      <Input
                        value={config.colors.accent}
                        onChange={(e) => updateColors('accent', e.target.value)}
                        className="font-mono text-xs"
                      />
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Presets</Label>
                    <div className="grid grid-cols-2 gap-2">
                      {COLOR_PRESETS.map((preset) => (
                        <button
                          key={preset.key}
                          type="button"
                          onClick={() => applyPreset(preset)}
                          className={cn(
                            'flex items-center gap-2 rounded-lg border p-2 text-xs transition-all hover:border-foreground/20',
                            config.colors.primary === preset.primary &&
                            config.colors.accent === preset.accent
                              ? 'border-indigo-500 ring-1 ring-indigo-500/30'
                              : 'border-muted'
                          )}
                        >
                          <div className="flex gap-0.5">
                            <div
                              className="w-4 h-4 rounded-full"
                              style={{ backgroundColor: preset.primary }}
                            />
                            <div
                              className="w-4 h-4 rounded-full"
                              style={{ backgroundColor: preset.accent }}
                            />
                          </div>
                          <span className="font-medium">{tp(preset.key)}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ── Bell Schedule ── */}
              {settingsTab === 'bell' && (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs">{tp('startTime')}</Label>
                    <Input
                      type="time"
                      value={config.bellSchedule.startTime}
                      onChange={(e) => updateBell('startTime', e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs">{tp('lessonDuration')}</Label>
                      <Input
                        type="number"
                        min={20}
                        max={90}
                        value={config.bellSchedule.lessonDuration}
                        onChange={(e) => updateBell('lessonDuration', Number(e.target.value))}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{tp('breakDuration')}</Label>
                      <Input
                        type="number"
                        min={5}
                        max={30}
                        value={config.bellSchedule.breakDuration}
                        onChange={(e) => updateBell('breakDuration', Number(e.target.value))}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs">{tp('lunchAfterPeriod')}</Label>
                      <Select
                        value={String(config.bellSchedule.lunchAfterPeriod)}
                        onValueChange={(v) => updateBell('lunchAfterPeriod', Number(v))}
                      >
                        <SelectTrigger className="h-8 text-sm">
                          <SelectValue>{config.bellSchedule.lunchAfterPeriod}-darsdan keyin</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {[3, 4, 5].map((n) => (
                            <SelectItem key={n} value={String(n)}>
                              {n}-darsdan keyin
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{tp('lunchDuration')}</Label>
                      <Input
                        type="number"
                        min={15}
                        max={90}
                        value={config.bellSchedule.lunchDuration}
                        onChange={(e) => updateBell('lunchDuration', Number(e.target.value))}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{tp('totalPeriods')}</Label>
                    <Select
                      value={String(config.bellSchedule.totalPeriods)}
                      onValueChange={(v) => updateBell('totalPeriods', Number(v))}
                    >
                      <SelectTrigger className="h-8 text-sm">
                        <SelectValue>{config.bellSchedule.totalPeriods} ta dars</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {[5, 6, 7, 8].map((n) => (
                          <SelectItem key={n} value={String(n)}>
                            {n} ta dars
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <Separator />

                  <ToggleInput
                    checked={config.bellSchedule.clubsEnabled}
                    onChange={(v) => updateBell('clubsEnabled', v)}
                    label={tp('clubsEnabled')}
                  />
                  {config.bellSchedule.clubsEnabled && (
                    <div className="space-y-1">
                      <Label className="text-xs">{tp('clubsDuration')}</Label>
                      <Input
                        type="number"
                        min={30}
                        max={120}
                        value={config.bellSchedule.clubsDuration}
                        onChange={(e) => updateBell('clubsDuration', Number(e.target.value))}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* ── Cell Content ── */}
              {settingsTab === 'content' && (
                <div className="space-y-3">
                  <ToggleInput
                    checked={config.display.showSubject}
                    onChange={(v) => updateDisplay('showSubject', v)}
                    label={tp('showSubject')}
                  />
                  <ToggleInput
                    checked={config.display.showTeacher}
                    onChange={(v) => updateDisplay('showTeacher', v)}
                    label={tp('showTeacher')}
                  />
                  <ToggleInput
                    checked={config.display.showRoom}
                    onChange={(v) => updateDisplay('showRoom', v)}
                    label={tp('showRoom')}
                  />
                  <Separator />
                  <ToggleInput
                    checked={config.display.showIcons}
                    onChange={(v) => updateDisplay('showIcons', v)}
                    label={tp('showIcons')}
                  />
                  <ToggleInput
                    checked={config.display.showBellSchedule}
                    onChange={(v) => updateDisplay('showBellSchedule', v)}
                    label={tp('showBellSchedule')}
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* ═══ Publish Card ═══ */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">{t('publish')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                variant={published ? 'default' : 'outline'}
                className={cn('w-full', published && 'bg-emerald-600 hover:bg-emerald-700 text-white')}
                onClick={() => setPublished(!published)}
              >
                {published ? (
                  <><Globe className="size-4 mr-1.5" /> {t('unpublish')}</>
                ) : (
                  <><GlobeLock className="size-4 mr-1.5" /> {t('publish')}</>
                )}
              </Button>

              {published && (
                <>
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-muted-foreground">{t('publicLink')}</Label>
                    <div className="flex gap-1.5">
                      <div className="flex-1 rounded-md border bg-muted/50 px-2.5 py-1.5 text-xs font-mono truncate">
                        {publicUrl}
                      </div>
                      <Button variant="outline" size="sm" className="shrink-0" onClick={handleCopy}>
                        {copied ? (
                          <><Check className="size-3.5 text-emerald-600" /> {t('copied')}</>
                        ) : (
                          <><Copy className="size-3.5" /> {t('copyLink')}</>
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-muted-foreground">{t('qrCode')}</Label>
                    <div className="flex justify-center p-3 rounded-lg border bg-white">
                      <QRPlaceholder size={120} />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-muted-foreground">Embed</Label>
                    <textarea
                      readOnly
                      value={embedCode}
                      className="w-full h-16 rounded-md border bg-muted/50 px-2.5 py-1.5 text-[10px] font-mono resize-none focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ═══ Right column: Preview ═══ */}
        <div className="flex-1 min-w-0">
          <div className="no-print mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-muted-foreground">
              {tp('preview')}
            </h2>
            <Button variant="outline" size="sm" onClick={handlePrint}>
              <Printer className="size-4 mr-1.5" />
              Chop etish
            </Button>
          </div>

          <div className="rounded-lg border overflow-auto bg-white shadow-sm">
            <PrintTimetable
              lessons={lessons}
              viewMode={filterBy}
              entityId={entityId}
              config={config}
              orientation={orientation}
              classesPerPage={classesPerPage}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
