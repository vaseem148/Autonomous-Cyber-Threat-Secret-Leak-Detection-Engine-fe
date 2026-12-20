'use client';

import { useTranslations } from 'next-intl';
import { ChartFrame, Legend, TooltipRow } from '@/components/charts/chart-frame';
import { TimeChart } from '@/components/charts/time-chart';
import { useFormat } from '@/lib/use-format';
import { useWorkspace } from '@/lib/workspace';
import { dayStarts, type UsagePoint } from './hours';

/**
 * Calls per hour over seven days: a card with our own use in grey and everybody else in vermilion.
 * A careful thief makes a few calls where we make thousands, so his hours are drawn a little taller
 * than they are.
 */
export function UsageChart({
  points,
  height = 220,
}: {
  points: readonly UsagePoint[];
  height?: number;
}) {
  const t = useTranslations('credential');
  const tc = useTranslations('charts');
  const format = useFormat();
  const { workspace } = useWorkspace();
  const used = points.some((point) => point.ours + point.unknown > 0);
  const moment = (hour: string) => format.list([format.weekday(hour), format.time(hour)]);
  const colors = { ours: 'var(--plain)', unknown: 'var(--alarm)' };
  return (
    <ChartFrame
      title={t('usage')}
      note={t(used ? 'usageNote' : 'usageNone')}
      table={() => ({
        head: [tc('hour'), t('ours'), t('unknown'), t('refusedCalls')],
        rows: [...points].reverse().map((point) => ({
          key: point.hour,
          cells: [
            moment(point.hour),
            format.number(point.ours),
            format.number(point.unknown),
            format.number(point.denied),
          ],
        })),
      })}
    >
      <Legend
        items={[
          { key: 'ours', label: t('ours'), color: colors.ours, shape: 'area' },
          { key: 'unknown', label: t('unknown'), color: colors.unknown, shape: 'area' },
        ]}
      />
      <TimeChart
        label={t('usage')}
        height={height - 28}
        whole
        points={points.map((point) => ({
          key: point.hour,
          title: moment(point.hour),
          label: format.date(point.hour),
        }))}
        labelled={dayStarts(points, workspace.utcOffsetMinutes)}
        series={[
          {
            key: 'ours',
            label: t('ours'),
            color: colors.ours,
            shape: 'area',
            values: points.map((point) => point.ours),
          },
          {
            key: 'unknown',
            label: t('unknown'),
            color: colors.unknown,
            shape: 'columns',
            least: 4,
            values: points.map((point) => point.unknown),
          },
        ]}
        format={format.number}
        axis={format.compact}
        extra={(index) =>
          points[index].denied ? (
            <ul>
              <TooltipRow label={t('refusedCalls')} value={format.number(points[index].denied)} />
            </ul>
          ) : null
        }
      />
    </ChartFrame>
  );
}
