'use client';

import { useTranslations } from 'next-intl';
import type { Text } from '@/lib/api/types';
import { useText } from '@/lib/text';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';

export interface ReasonItem {
  text: Text | string;
  /** Above zero it speaks for, below zero against. The size is how much it counts. */
  weight: number;
}

/** Weak reasons must look weak, so the scale does not shrink below this. */
const SMALLEST_SCALE = 2;

/**
 * Why something was decided: each reason with a bar that points to one side of a middle line. Full
 * bars speak for, hollow bars against, and the signed number is printed. Keeps the order it gets.
 */
export function Reasons({
  items,
  label,
  forLabel,
  againstLabel,
  tone = 'ink',
  className,
}: {
  items: readonly ReasonItem[];
  /** What the list explains, for screen readers. */
  label: string;
  /** Instead of "Speaks for" and "Speaks against". */
  forLabel?: string;
  againstLabel?: string;
  /** Colour of what speaks for. `alarm` when it speaks for a stranger. */
  tone?: 'ink' | 'alarm';
  className?: string;
}) {
  const t = useTranslations('signs');
  const t2 = useText();
  const format = useFormat();
  const most = Math.max(SMALLEST_SCALE, ...items.map((item) => Math.abs(item.weight)));
  const pro = forLabel ?? t('for');
  const contra = againstLabel ?? t('against');
  const full = tone === 'alarm' ? 'border-alarm bg-alarm' : 'border-foreground bg-foreground';
  return (
    <div className={cn('@container text-sm', className)}>
      <p
        className="mb-1 grid grid-cols-2 caps text-muted-foreground @lg:ms-auto @lg:w-68 @lg:pe-12"
        aria-hidden
      >
        <span className="flex items-center justify-end gap-1.5 border-e border-axis pe-1.5 text-end">
          {contra}
          <span className="size-2 shrink-0 border border-foreground" />
        </span>
        <span className="flex items-center gap-1.5 ps-1.5">
          <span className={cn('size-2 shrink-0 border', full)} />
          {pro}
        </span>
      </p>
      <ul aria-label={label} className="divide-y border-y">
        {items.map((item, index) => {
          const against = item.weight < 0;
          const width = `${(Math.abs(item.weight) / most) * 50}%`;
          return (
            <li
              key={index}
              data-reason={against ? 'against' : 'for'}
              className="grid grid-cols-[minmax(0,1fr)_3rem] items-center gap-y-1.5 py-2 @lg:grid-cols-[minmax(0,1fr)_14rem_3rem]"
            >
              <span className="pe-3 text-pretty">
                {typeof item.text === 'string' ? item.text : t2(item.text)}
                <span className="sr-only">: {against ? contra : pro}</span>
              </span>
              <span
                className="relative order-last col-span-2 h-3 @lg:order-none @lg:col-span-1"
                aria-hidden
              >
                <span className="absolute -inset-y-1 start-1/2 w-px bg-axis" />
                <span
                  className={cn(
                    'absolute inset-y-0 min-w-0.5 border',
                    against ? 'end-1/2 border-foreground bg-card' : cn('start-1/2', full),
                  )}
                  style={{ width }}
                />
              </span>
              <span className="text-end font-mono text-xs tabular">
                {format.signed(item.weight, 1)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
