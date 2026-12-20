import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/** A table with hairlines. On a narrow screen it scrolls by itself, not the page. */
export function Table({
  label,
  className,
  wrapClassName,
  ...props
}: ComponentProps<'table'> & { label: string; wrapClassName?: string }) {
  return (
    <div
      className={cn('scrollbar-thin overflow-auto -outline-offset-2', wrapClassName)}
      tabIndex={0}
      role="region"
      aria-label={label}
    >
      <table
        className={cn(
          'w-full text-sm [&_tbody_tr]:border-b [&_tbody_tr:last-child]:border-b-0',
          className,
        )}
        {...props}
      />
    </div>
  );
}

/** `end` for numbers, which line up at their last digit. */
export function Th({
  end,
  className,
  scope = 'col',
  ...props
}: ComponentProps<'th'> & { end?: boolean }) {
  return (
    <th
      scope={scope}
      className={cn(
        'px-3 whitespace-nowrap',
        scope === 'col'
          ? 'border-b border-foreground py-2 caps text-muted-foreground'
          : 'py-2 font-semibold',
        end ? 'text-end' : 'text-start',
        className,
      )}
      {...props}
    />
  );
}

export function Td({ end, className, ...props }: ComponentProps<'td'> & { end?: boolean }) {
  return (
    <td
      className={cn(
        'px-3 py-2',
        end ? 'text-end font-mono text-xs whitespace-nowrap tabular' : 'text-start',
        className,
      )}
      {...props}
    />
  );
}
