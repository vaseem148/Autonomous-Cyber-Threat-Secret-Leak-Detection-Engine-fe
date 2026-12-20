'use client';

import { useTranslations } from 'next-intl';
import { ChartFrame } from '@/components/charts/chart-frame';
import { TimeChart } from '@/components/charts/time-chart';
import { Mark } from '@/components/mark';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';
import { dayStarts, type EvidencePoint, signSteps } from './hours';

/** Above a trillion to one the number says nothing more, so the axis ends there. */
const MOST = 12;

/**
 * How strongly the use of a key speaks for a stranger, hour by hour, and the line from which on
 * Kashif raises the alarm: a card with the chart and its table. `line` and the evidence are log10 of
 * the odds. The tooltip shows what each of the four signs adds or takes away. `now` is the current
 * value of the key: after a decision it is ahead of the last full hour.
 */
export function EvidenceChart({
  points,
  line,
  now = points.at(-1)?.logOdds ?? 0,
  height = 220,
}: {
  points: readonly EvidencePoint[];
  line: number;
  now?: number;
  height?: number;
}) {
  const t = useTranslations('credential');
  const tc = useTranslations('charts');
  const format = useFormat();
  const { workspace } = useWorkspace();
  const calm = now === 0 && points.every((point) => point.logOdds === 0);
  const alarm = format.odds(line);
  const moment = (hour: string) => format.list([format.weekday(hour), format.time(hour)]);
  return (
    <ChartFrame
      title={t('evidence')}
      note={
        calm
          ? t('evidenceCalm', { line: alarm })
          : t.rich('evidenceNow', {
              now: format.odds(now),
              line: alarm,
              mark: (inside) => <Mark>{inside}</Mark>,
            })
      }
      table={() => ({
        head: [
          tc('hour'),
          t('odds'),
          t('signs.network'),
          t('signs.probing'),
          t('signs.refused'),
          t('signs.volume'),
        ],
        rows: [...points].reverse().map((point) => ({
          key: point.hour,
          cells: [
            moment(point.hour),
            format.odds(point.logOdds),
            ...signSteps(point).map((step) => format.odds(step.weight)),
          ],
        })),
      })}
    >
      <TimeChart
        label={t('evidence')}
        height={height}
        points={points.map((point) => ({
          key: point.hour,
          title: moment(point.hour),
          label: format.date(point.hour),
        }))}
        labelled={dayStarts(points, workspace.utcOffsetMinutes)}
        series={[
          {
            key: 'odds',
            label: t('odds'),
            color: 'var(--foreground)',
            shape: 'area',
            values: points.map((point) => Math.min(point.logOdds, MOST)),
          },
        ]}
        format={format.odds}
        // Steps of 10, 100 or 100,000, but never of 320.
        whole
        rule={{ value: line, label: t('alarmLine', { odds: alarm }), color: 'var(--alarm)' }}
        extra={(index) => <Signs point={points[index]} />}
      />
    </ChartFrame>
  );
}

/** What each sign does to the odds, stacked one after the other. Full bars speak for a stranger. */
function Signs({ point }: { point: EvidencePoint }) {
  const t = useTranslations('credential');
  const format = useFormat();
  const steps = signSteps(point);
  if (steps.every((step) => step.weight === 0)) return null;
  const levels = steps.map((step) => step.to);
  const low = Math.min(0, ...levels);
  const span = Math.max(1, ...levels) - low;
  return (
    <ul className="mt-1.5 border-t pt-1.5">
      {steps.map(({ sign, weight, from, to }) => (
        <li key={sign} className="flex items-center gap-2 py-0.5">
          <span className="min-w-0 flex-1 text-muted-foreground">{t(`signs.${sign}`)}</span>
          <span className="relative h-2 w-14 shrink-0 max-sm:hidden" dir="ltr">
            <span
              className={cn(
                'absolute inset-y-0 min-w-0.5 border',
                weight < 0 ? 'border-foreground bg-popover' : 'border-alarm bg-alarm',
              )}
              style={{
                left: `${((Math.min(from, to) - low) / span) * 100}%`,
                width: `${(Math.abs(weight) / span) * 100}%`,
              }}
            />
          </span>
          <span className="min-w-18 text-end font-mono font-semibold whitespace-nowrap tabular">
            {format.odds(weight)}
          </span>
        </li>
      ))}
    </ul>
  );
}
