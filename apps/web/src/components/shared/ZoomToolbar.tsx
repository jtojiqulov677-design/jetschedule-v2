'use client';

import * as React from 'react';
import { Minus, Plus, RotateCcw, Maximize2, Minimize2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { cn } from 'cn';

interface ZoomToolbarProps {
  zoom: number;
  canZoomIn: boolean;
  canZoomOut: boolean;
  isFullscreen: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onToggleFullscreen: () => void;
  /** Translation namespace – 'timetable' or 'constraints' */
  ns?: 'timetable' | 'constraints';
}

export function ZoomToolbar({
  zoom,
  canZoomIn,
  canZoomOut,
  isFullscreen,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onToggleFullscreen,
}: ZoomToolbarProps) {
  const t = useTranslations('timetable');

  return (
    <div className="flex items-center gap-1 rounded-md border border-border bg-muted/50 px-1 py-0.5">
      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7"
        onClick={onZoomOut}
        disabled={!canZoomOut}
        title={t('zoomOut')}
      >
        <Minus className="h-3.5 w-3.5" />
      </Button>

      <button
        type="button"
        onClick={onResetZoom}
        className={cn(
          'min-w-[3rem] rounded px-1.5 py-0.5 text-xs font-medium tabular-nums transition-colors',
          zoom !== 100
            ? 'text-primary hover:bg-accent cursor-pointer'
            : 'text-muted-foreground cursor-default'
        )}
        title={t('resetZoom')}
      >
        {zoom}%
      </button>

      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7"
        onClick={onZoomIn}
        disabled={!canZoomIn}
        title={t('zoomIn')}
      >
        <Plus className="h-3.5 w-3.5" />
      </Button>

      <div className="mx-0.5 h-4 w-px bg-border" />

      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7"
        onClick={onToggleFullscreen}
        title={isFullscreen ? t('exitFullscreen') : t('fullscreen')}
      >
        {isFullscreen ? (
          <X className="h-3.5 w-3.5" />
        ) : (
          <Maximize2 className="h-3.5 w-3.5" />
        )}
      </Button>
    </div>
  );
}
