'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { Mark } from '@/components/mark';
import { Stamp } from '@/components/stamp';
import { Button } from '@/components/ui/button';
import type { Option, OptionKind, Plan } from '@/lib/api/types';
import { useText } from '@/lib/text';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { after } from './after';
import { mostOf, partsOf, printed } from './costs';

/** One colour per kind of cost, here and in the curve below. */
export const COST_COLORS = { theft: 'var(--alarm)', downtime: 'var(--foreground)' } as const;

/**
 * Every way out as one bar: what a thief is expected to take until the old key is dead, plus what
 * the company loses while services stand still. All bars share one scale.
 */
export function OptionList({
  plan,
  chosen,
  choices,
  verb,
  busy,
  onChoose,
}: {
  plan: Plan;
  /** What is being done or was done. */
  chosen: OptionKind | null;
  /** The options that get a button. */
  choices: ReadonlySet<OptionKind>;
  verb: 'choose' | 'instead';
  busy: boolean;
  onChoose: (kind: OptionKind) => void;
}) {
  const most = mostOf(plan.options);
  return (
    <ul className="divide-y border-t">
      {plan.options.map((option) => (
        <Row
          key={option.kind}
          option={option}
          since={plan.at}
          most={most}
          cheapest={option.kind === plan.recommended}
          chosen={option.kind === chosen}
          button={choices.has(option.kind) ? { verb, busy, onClick: onChoose } : null}
        />
      ))}
    </ul>
  );
}

function Row({
  option,
  since,
  most,
  cheapest,
  chosen,
  button,
}: {
  option: Option;
  since: string;
  most: number;
  cheapest: boolean;
  chosen: boolean;
  button: {
    verb: 'choose' | 'instead';
    busy: boolean;
    onClick: (kind: OptionKind) => void;
  } | null;
}) {
  const t = useTranslations('cases');
  const t2 = useText();
  const format = useFormat();
  const title = useId();
  const costs = printed(option, option.total);
  const total = format.money(costs.total);
  const later = t('deadAfter', {
    duration: after(format.duration(Date.parse(option.at) - Date.parse(since))),
  });
  const dead = {
    revoke: t('deadAtOnce'),
    rotate: later,
    wait: format.list([format.time(option.at), later]),
  }[option.kind];
  return (
    <li
      data-option={option.kind}
      data-cheapest={cheapest || undefined}
      data-chosen={chosen || undefined}
      className="py-4"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
          <h4 id={title} className={cn('font-bold', !option.possible && 'text-muted-foreground')}>
            {t2(option.title)}
          </h4>
          {chosen ? <Stamp tone="wait">{t('chosen')}</Stamp> : null}
          {cheapest ? <Stamp>{t('cheapest')}</Stamp> : null}
        </div>
        {option.possible ? (
          <p className="font-mono font-bold whitespace-nowrap tabular">
            {cheapest ? <Mark>{total}</Mark> : total}
          </p>
        ) : null}
      </div>
      {option.possible ? (
        <>
          <CostBar option={option} most={most} />
          <p className="max-w-2xl text-sm text-pretty text-muted-foreground">{t2(option.detail)}</p>
        </>
      ) : (
        <p className="mt-1 max-w-2xl text-sm text-pretty text-muted-foreground">
          {t('impossible')}
        </p>
      )}
      {option.possible ? (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-3">
          <dl className="flex flex-wrap gap-x-5 gap-y-1 text-xs">
            <Part label={t('theft')} value={format.money(costs.theft)} color={COST_COLORS.theft} />
            <Part
              label={t('downtime')}
              value={format.money(costs.downtime)}
              color={COST_COLORS.downtime}
            />
            <Part label={t('dead')} value={dead} />
          </dl>
          {button ? (
            <Button
              variant="outline"
              size="sm"
              data-choose={option.kind}
              aria-describedby={title}
              disabled={button.busy}
              onClick={() => button.onClick(option.kind)}
              className="sm:ms-auto"
            >
              {t(button.verb)}
            </Button>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

/** Starts at a common line, so the ends can be compared. The numbers are written below. */
function CostBar({ option, most }: { option: Option; most: number }) {
  const parts = partsOf(option, most);
  return (
    <div className="my-2.5 flex h-5 gap-0.5 border-s border-axis" aria-hidden>
      {(['theft', 'downtime'] as const).map((part) =>
        parts[part] > 0 ? (
          <div
            key={part}
            className="min-w-0.75 transition-[width] duration-500"
            style={{ width: `${parts[part]}%`, background: COST_COLORS[part] }}
          />
        ) : null,
      )}
    </div>
  );
}

function Part({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="flex items-baseline gap-1.5">
      {color ? (
        <span className="size-2.5 shrink-0 self-center" style={{ background: color }} aria-hidden />
      ) : null}
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-semibold tabular">{value}</dd>
    </div>
  );
}
