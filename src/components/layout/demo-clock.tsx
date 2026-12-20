'use client';

import {
  CalendarClockIcon,
  ChevronsRightIcon,
  FastForwardIcon,
  Loader2Icon,
  PauseIcon,
  PlayIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip } from '@/components/ui/tooltip';
import { useClock } from '@/lib/clock';
import { useDemoClock } from '@/lib/demo-clock';
import { dayAt } from '@/lib/format';
import { useFormat } from '@/lib/use-format';
import { useWorkspace } from '@/lib/workspace';

/** The time in the company. `data-clock` carries the day for the scripts that drive the app. */
function ClockTime() {
  const format = useFormat();
  const clock = useClock();
  if (!clock) return null;
  const iso = new Date(clock).toISOString();
  return (
    <time dateTime={iso} data-clock={dayAt(clock)} className="truncate">
      {/* Boxes of their own: in Arabic the year and the hour would otherwise read as one number. */}
      <span className="inline-block sm:hidden">{format.date(iso)}</span>
      <span className="inline-block max-sm:hidden">{format.dateYear(iso)}</span>{' '}
      <span className="inline-block">{format.time(iso)}</span>
    </time>
  );
}

/** The time, pause or run, and a menu to skip ahead. Only the demo company has the controls. */
export function HeaderClock() {
  const t = useTranslations('clock');
  const { canEdit, workspace } = useWorkspace();
  const { demo, moving, skip, setRunning, busy } = useDemoClock();
  const control = 'h-full w-8 rounded-none border-0 border-s pointer-coarse:h-full';
  return (
    <div
      role="group"
      aria-label={workspace.isSimulated ? t('label') : t('liveLabel')}
      data-moving={moving}
      className="flex h-9 min-w-0 items-stretch rounded-md border border-input bg-card text-xs pointer-coarse:h-10.5"
    >
      <Tooltip
        content={workspace.isSimulated ? t('hint', { speed: demo?.speed ?? 120 }) : t('liveHint')}
      >
        <span className="flex min-w-0 items-center gap-2 px-2.5 font-mono whitespace-nowrap tabular">
          {moving ? (
            <Loader2Icon className="size-3.5 shrink-0 animate-spin" aria-hidden />
          ) : (
            <CalendarClockIcon
              className="size-3.5 shrink-0 text-muted-foreground max-sm:hidden"
              aria-hidden
            />
          )}
          <ClockTime />
          {moving ? <span className="sr-only">{t('moving')}</span> : null}
        </span>
      </Tooltip>
      {demo && canEdit ? (
        <>
          <Button
            variant="ghost"
            size="icon-sm"
            className={control}
            data-action="run-clock"
            data-running={demo.running}
            aria-label={demo.running ? t('pause') : t('run')}
            title={demo.running ? t('pause') : t('run')}
            disabled={busy || moving}
            onClick={() => setRunning(!demo.running)}
          >
            {demo.running ? <PauseIcon aria-hidden /> : <PlayIcon aria-hidden />}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                className={control}
                data-menu="skip"
                aria-label={t('skip')}
                title={t('skip')}
                disabled={moving}
              >
                <FastForwardIcon className="rtl:-scale-x-100" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel className="caps text-muted-foreground">
                {t('day', { day: demo.day, last: demo.lastDay })}
              </DropdownMenuLabel>
              <DropdownMenuItem data-skip="1" onSelect={() => skip(1)}>
                <ChevronsRightIcon className="rtl:-scale-x-100" aria-hidden />
                {t('skipDay')}
              </DropdownMenuItem>
              <DropdownMenuItem data-skip="7" onSelect={() => skip(7)}>
                <FastForwardIcon className="rtl:-scale-x-100" aria-hidden />
                {t('skipWeek')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      ) : null}
    </div>
  );
}
