'use client';

import { CheckIcon, TriangleAlertIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Text } from '@/lib/api/types';
import { useText } from '@/lib/text';
import { cn } from '@/lib/utils';

export interface FactItem {
  label: Text | string;
  value: ReactNode;
  tone?: 'good' | 'bad' | 'plain';
}

const SIGNS = {
  good: { icon: CheckIcon, color: 'text-safe' },
  bad: { icon: TriangleAlertIcon, color: 'text-alarm' },
} as const;

/** Name and value pairs, one under the other, like the first page of a file. */
export function Facts({ items, className }: { items: readonly FactItem[]; className?: string }) {
  const t2 = useText();
  return (
    <dl className={cn('divide-y border-y text-sm', className)}>
      {items.map((item, index) => {
        const sign = item.tone && item.tone !== 'plain' ? SIGNS[item.tone] : null;
        return (
          <div key={index} className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5 py-2">
            <dt className="min-w-0 flex-1 basis-32 text-muted-foreground">
              {typeof item.label === 'string' ? item.label : t2(item.label)}
            </dt>
            <dd
              data-tone={item.tone}
              className="flex min-w-0 flex-1 basis-40 items-baseline gap-1.5 font-medium wrap-anywhere"
            >
              {sign ? (
                <sign.icon
                  className={cn('size-3.5 shrink-0 translate-y-0.5', sign.color)}
                  aria-hidden
                />
              ) : null}
              <span dir="auto">{item.value}</span>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
