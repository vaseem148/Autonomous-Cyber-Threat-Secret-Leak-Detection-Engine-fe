'use client';

import { ArrowRightIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Mark } from '@/components/mark';
import { Link } from '@/i18n/navigation';
import type { Live } from '@/lib/api/types';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';

const CELL = '@container min-w-0 bg-card px-4 py-3.5 sm:px-5';

function Figure({
  label,
  value,
  hint,
  alarm = false,
  small = false,
}: {
  label: string;
  value: ReactNode;
  hint: ReactNode;
  alarm?: boolean;
  /** For a long number: the four stand side by side and must not be cut. */
  small?: boolean;
}) {
  return (
    <>
      <span className={cn('block caps', alarm ? 'text-alarm' : 'text-muted-foreground')}>
        {label}
      </span>
      <span
        className={cn(
          'mt-1 flex h-8 items-center font-bold tracking-tight whitespace-nowrap tabular',
          small ? 'text-lg @min-[8.5rem]:text-xl' : 'text-2xl @min-[8.5rem]:text-3xl',
          alarm && 'text-alarm',
        )}
      >
        {value}
      </span>
      <span className="mt-1.5 block text-xs text-pretty text-muted-foreground">{hint}</span>
    </>
  );
}

/** Four figures, and beside them what the product is for: how long a leaked key stayed valid. */
export function Numbers({ live }: { live: Live }) {
  const t = useTranslations('live.numbers');
  const format = useFormat();
  const { numbers } = live;
  const strangers = numbers.strangersNow > 0;
  const risk = format.moneyShort(numbers.valueAtRisk);
  return (
    <div className="grid gap-px overflow-hidden rounded-md border border-t-2 border-t-foreground bg-border xl:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]">
      <ul aria-label={t('label')} className="grid grid-cols-2 gap-px md:grid-cols-4">
        <li className={CELL} data-figure="open">
          <Figure
            label={t('openLeaks')}
            value={format.number(numbers.openLeaks)}
            hint={t('openLeaksHint', { found: format.number(numbers.leaksFound) })}
          />
        </li>
        <li className="grid" data-figure="waiting">
          <Link
            href="/cases?status=waiting"
            className={cn(CELL, 'group -outline-offset-2 transition-colors hover:bg-muted')}
          >
            <Figure
              label={t('waiting')}
              value={
                <span className="flex flex-1 items-center justify-between gap-2">
                  {numbers.waiting > 0 ? (
                    <Mark>{format.number(numbers.waiting)}</Mark>
                  ) : (
                    format.number(0)
                  )}
                  <ArrowRightIcon
                    className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
                    aria-hidden
                  />
                </span>
              }
              hint={numbers.waiting > 0 ? t('waitingHint') : t('waitingNone')}
            />
          </Link>
        </li>
        <li className={cn(CELL, strangers && 'bg-alarm-soft')} data-figure="strangers">
          <Figure
            label={t('strangers')}
            value={format.number(numbers.strangersNow)}
            hint={strangers ? t('strangersHint') : t('strangersNone')}
            alarm={strangers}
          />
        </li>
        <li className={CELL} data-figure="risk">
          <Figure
            label={t('risk')}
            value={<span title={format.money(numbers.valueAtRisk)}>{risk}</span>}
            hint={t('riskHint')}
            small={risk.length > 9}
          />
        </li>
      </ul>
      <Compare live={live} />
    </div>
  );
}

/** Below ten hours a tenth matters. */
const rounded = (hours: number) => (hours < 10 ? Math.round(hours * 10) / 10 : Math.round(hours));

/** Two bars on one scale. The second one is hard to see, and that is the point. */
function Compare({ live }: { live: Live }) {
  const t = useTranslations('live.compare');
  const format = useFormat();
  const { medianHoursBefore, medianHoursAfter } = live.numbers;
  const rows = [
    { key: 'before', hours: medianHoursBefore, color: 'bg-plain' },
    { key: 'since', hours: medianHoursAfter, color: 'bg-safe' },
  ] as const;
  const most = Math.max(medianHoursBefore ?? 0, medianHoursAfter ?? 0, 1);
  return (
    <div className={CELL} data-compare>
      <p className="caps text-muted-foreground">{t('title')}</p>
      <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5 text-sm">
        {rows.map(({ key, hours, color }) => (
          <div key={key} className="col-span-2 grid grid-cols-subgrid items-center">
            <dt>{t(key)}</dt>
            <dd className="flex items-center gap-2">
              {hours === null ? (
                <span className="text-muted-foreground">–</span>
              ) : (
                <>
                  <span
                    className={cn('h-3.5 min-w-0.5', color)}
                    style={{ width: `calc((100% - 6rem) * ${hours / most})` }}
                    aria-hidden
                  />
                  <span className="font-bold whitespace-nowrap tabular">
                    {t('hours', { count: rounded(hours) })}
                  </span>
                </>
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-muted-foreground">
        {live.installedAt ? t('note', { date: format.dateYear(live.installedAt) }) : t('noteNew')}
      </p>
    </div>
  );
}
