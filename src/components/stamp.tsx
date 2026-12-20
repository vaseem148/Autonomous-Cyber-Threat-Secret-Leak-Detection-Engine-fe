import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

const TONES = {
  /** A plain fact: a role, a kind, a place. */
  ink: 'border-foreground text-foreground',
  /** A stranger, danger. */
  alarm: 'border-alarm text-alarm',
  /** Revoked, ours, over. */
  safe: 'border-safe text-safe',
  /** Somebody has to act. Filled, so it is the first thing seen. */
  wait: 'border-foreground bg-bar text-background',
  /** Good to know, not more. */
  quiet: 'border-input text-muted-foreground',
} as const;

export type StampTone = keyof typeof TONES;

/** A small label, stamped on a file: REVOKED, WAITING FOR YOU, STRANGER. */
export function Stamp({
  tone = 'ink',
  className,
  ...props
}: ComponentProps<'span'> & { tone?: StampTone }) {
  return (
    <span
      data-slot="stamp"
      data-tone={tone}
      className={cn(
        'inline-flex min-h-5 w-fit items-center gap-1 rounded-md border px-1.5 align-bottom caps whitespace-nowrap [&_svg]:size-3 [&_svg]:shrink-0',
        TONES[tone],
        className,
      )}
      {...props}
    />
  );
}
