import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** One of the three questions: its number, what was graded, and the cards with the answers. */
export function Question({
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
  return (
    <section aria-labelledby={`question-${number}`} className="mt-10 first:mt-0">
      <div className="mb-4 flex gap-3">
        <span
          className="mt-0.5 grid size-7 shrink-0 place-items-center bg-bar text-sm font-bold text-background tabular"
          aria-hidden
        >
          {number}
        </span>
        <div className="min-w-0">
          <h2 id={`question-${number}`} className="text-xl display">
            {title}
          </h2>
          <p className="mt-1 max-w-3xl text-sm text-pretty text-muted-foreground">{body}</p>
        </div>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">{children}</div>
    </section>
  );
}

/** A number in a table with its bar. `mark` is a limit on the same scale. */
export function BarCell({
  share,
  text,
  strong = false,
  mark,
}: {
  share: number;
  text: ReactNode;
  strong?: boolean;
  mark?: number;
}) {
  const percent = (value: number) => `${Math.min(1, Math.max(0, value)) * 100}%`;
  return (
    <span className="flex items-center gap-3">
      <span className="relative h-2.5 w-full min-w-14 bg-secondary/70" aria-hidden>
        <span
          className={cn(
            'absolute inset-y-0 start-0 min-w-0.5 transition-[width] duration-500',
            strong ? 'bg-foreground' : 'bg-plain',
          )}
          style={{ width: percent(share) }}
        />
        {mark === undefined ? null : (
          <span
            className="absolute -inset-y-1 w-0.5 bg-alarm"
            style={{ insetInlineStart: percent(mark) }}
          />
        )}
      </span>
      <span className={cn('min-w-11 text-end font-mono text-xs tabular', strong && 'font-bold')}>
        {text}
      </span>
    </span>
  );
}
