'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Legend } from '@/components/charts/chart-frame';
import { OddsMeter } from '@/components/live/odds-meter';
import { Mark } from '@/components/mark';
import { Reasons } from '@/components/reasons';
import { Redacted } from '@/components/redacted';
import { Stamp } from '@/components/stamp';
import { Card } from '@/components/ui/card';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';

/** One step with a piece of the real interface in it. The stamp says that its numbers are made up. */
function Step({
  number,
  title,
  body,
  children,
}: {
  number: number;
  title: string;
  body: string;
  children: ReactNode;
}) {
  const t = useTranslations('landing.how');
  return (
    <li className="flex min-w-0 flex-col border-t px-4 py-5 sm:px-5 lg:border-t-0 lg:not-first:border-s">
      <h3 className="flex items-center gap-2.5 text-lg font-bold">
        <span
          className="grid size-6 shrink-0 place-items-center bg-bar text-xs text-background tabular"
          aria-hidden
        >
          {number}
        </span>
        {title}
      </h3>
      <p className="mt-2 text-sm text-pretty text-muted-foreground">{body}</p>
      <div className="relative mt-6 flex-1 border border-input p-4">
        <Stamp tone="quiet" className="absolute end-3 -top-2.5 bg-card">
          {t('example')}
        </Stamp>
        {children}
      </div>
    </li>
  );
}

function Finds() {
  const t = useTranslations('landing.how.finds');
  return (
    <>
      <p className="text-sm font-semibold">{t('kind')}</p>
      <Redacted mask="ghp_••••3kQ9" className="mt-1 text-lg" />
      <Reasons
        className="mt-4"
        label={t('title')}
        items={[
          { text: t('place'), weight: 2.1 },
          { text: t('checksum'), weight: 1.5 },
          { text: t('comment'), weight: -0.6 },
        ]}
      />
    </>
  );
}

const LINE = 4.42;
const HOURS = [
  { at: '09:00', sign: 'network', odds: 0.5 },
  { at: '10:00', sign: 'looking', odds: 1.95 },
  { at: '11:00', sign: 'refused', odds: 3.6 },
  { at: '12:00', sign: 'copying', odds: 4.79 },
] as const;

function Watches() {
  const t = useTranslations('landing.how.watches');
  const format = useFormat();
  return (
    <ol className="space-y-4">
      {HOURS.map(({ at, sign, odds }) => {
        const alarm = odds >= LINE;
        return (
          <li key={at}>
            <p className="flex items-baseline gap-2.5 text-sm">
              <span className="font-mono text-xs text-muted-foreground">{at}</span>
              {t(sign)}
            </p>
            <OddsMeter logOdds={odds} line={LINE} className="mt-2 h-2" />
            <p
              className={cn(
                'mt-1.5 flex min-h-5 items-center justify-between text-xs font-semibold tabular',
                alarm && 'text-alarm',
              )}
            >
              {format.odds(odds)}
              {alarm ? (
                <Stamp tone="alarm" className="bg-alarm text-alarm-ink">
                  {t('stranger')}
                </Stamp>
              ) : null}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

const CHOICES = [
  { key: 'now', downtime: 46_000, theft: 1_200 },
  { key: 'rotate', downtime: 1_500, theft: 7_900 },
  { key: 'wait', downtime: 9_000, theft: 21_000 },
] as const;
const costOf = (choice: (typeof CHOICES)[number]) => choice.downtime + choice.theft;
const LEAST = Math.min(...CHOICES.map(costOf));
const GREATEST = Math.max(...CHOICES.map(costOf));

function Decides() {
  const t = useTranslations('landing.how.decides');
  const format = useFormat();
  return (
    <>
      <ul className="space-y-3">
        {CHOICES.map((choice) => {
          const cost = costOf(choice);
          const best = cost === LEAST;
          return (
            <li key={choice.key}>
              <p className="flex items-baseline justify-between gap-3 text-sm">
                <span className={cn(best && 'font-semibold')}>{t(choice.key)}</span>
                <span className="font-semibold whitespace-nowrap tabular">
                  {best ? <Mark>{format.money(cost)}</Mark> : format.money(cost)}
                </span>
              </p>
              <div className="mt-1.5 flex h-5 items-center">
                <span
                  className="h-3 bg-plain"
                  style={{ width: `${(choice.downtime / GREATEST) * 100}%` }}
                  aria-hidden
                />
                <span
                  className="h-3 border-s border-card bg-alarm"
                  style={{ width: `${(choice.theft / GREATEST) * 100}%` }}
                  aria-hidden
                />
                {best ? <Stamp className="ms-auto">{t('cheapest')}</Stamp> : null}
              </div>
            </li>
          );
        })}
      </ul>
      <Legend
        className="mt-5 mb-0 border-t pt-3"
        items={[
          { key: 'downtime', label: t('downtime'), color: 'var(--plain)', shape: 'area' },
          { key: 'theft', label: t('theft'), color: 'var(--alarm)', shape: 'area' },
        ]}
      />
    </>
  );
}

/** Finding, watching, deciding: the three things of the product, each shown and not described. */
export function HowItWorks() {
  const t = useTranslations('landing.how');
  return (
    <section>
      <h2 className="text-2xl display">{t('title')}</h2>
      <Card className="mt-5">
        <ol className="-mt-px grid lg:mt-0 lg:grid-cols-3">
          <Step number={1} title={t('finds.title')} body={t('finds.body')}>
            <Finds />
          </Step>
          <Step number={2} title={t('watches.title')} body={t('watches.body')}>
            <Watches />
          </Step>
          <Step number={3} title={t('decides.title')} body={t('decides.body')}>
            <Decides />
          </Step>
        </ol>
      </Card>
    </section>
  );
}
