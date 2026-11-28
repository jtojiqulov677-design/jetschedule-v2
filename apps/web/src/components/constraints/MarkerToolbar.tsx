'use client';

import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

export type MarkerType = 'forbidden' | 'unwanted' | 'mandatory' | 'eraser';

interface MarkerToolbarProps {
  activeTool: MarkerType;
  onToolChange: (tool: MarkerType) => void;
}

const markerConfig: Record<
  MarkerType,
  { icon: string; colorClasses: string; activeRing: string }
> = {
  forbidden: {
    icon: '🔴',
    colorClasses: 'bg-red-50 hover:bg-red-100 dark:bg-red-950/30 dark:hover:bg-red-950/50',
    activeRing: 'ring-2 ring-red-500 ring-offset-2 dark:ring-offset-background',
  },
  unwanted: {
    icon: '🟡',
    colorClasses: 'bg-yellow-50 hover:bg-yellow-100 dark:bg-amber-950/30 dark:hover:bg-amber-950/50',
    activeRing: 'ring-2 ring-yellow-500 ring-offset-2 dark:ring-offset-background',
  },
  mandatory: {
    icon: '🔵',
    colorClasses: 'bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/30 dark:hover:bg-blue-950/50',
    activeRing: 'ring-2 ring-blue-500 ring-offset-2 dark:ring-offset-background',
  },
  eraser: {
    icon: '⬜',
    colorClasses: 'bg-gray-50 hover:bg-gray-100 dark:bg-gray-800/30 dark:hover:bg-gray-800/50',
    activeRing: 'ring-2 ring-gray-400 ring-offset-2 dark:ring-offset-background',
  },
};

const toolKeys: MarkerType[] = ['forbidden', 'unwanted', 'mandatory', 'eraser'];

export function MarkerToolbar({ activeTool, onToolChange }: MarkerToolbarProps) {
  const t = useTranslations('constraints');

  return (
    <TooltipProvider delay={300}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-muted-foreground mr-1 whitespace-nowrap">
          {t('markerTool')}:
        </span>
        {toolKeys.map((tool) => {
          const config = markerConfig[tool];
          const isActive = activeTool === tool;

          return (
            <Tooltip key={tool}>
              <TooltipTrigger
                render={
                  <button
                    type="button"
                    onClick={() => onToolChange(tool)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium transition-all select-none',
                      config.colorClasses,
                      isActive && config.activeRing
                    )}
                  />
                }
              >
                <span className="text-base leading-none">{config.icon}</span>
                <span className="hidden sm:inline">{t(`marker_${tool}`)}</span>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                {t(`marker_${tool}_desc`)}
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </TooltipProvider>
  );
}
