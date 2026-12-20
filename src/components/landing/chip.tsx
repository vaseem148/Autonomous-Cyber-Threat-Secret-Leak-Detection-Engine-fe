import { cn } from '@/lib/utils';

const TONES = {
  leak: 'border-alarm bg-alarm text-alarm-ink',
  review: 'border-foreground bg-foreground text-background',
  ignored: 'border-safe bg-card text-safe',
  /** A list of patterns raises an alarm for it. */
  raised: 'border-foreground bg-foreground text-background',
  /** A list of patterns does not see it. */
  missed: 'border-dashed border-alarm bg-card text-alarm',
  nothing: 'border-transparent bg-secondary text-muted-foreground',
} as const;

/** The number of something found: the same in the text, in the list and in the comparison. */
export function Chip({
  number,
  tone,
  chosen = false,
  className,
}: {
  number: number;
  tone: keyof typeof TONES;
  /** Its reasons are open right now. */
  chosen?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-grid h-4 min-w-4 shrink-0 place-items-center border px-0.5 font-sans text-[10px] leading-none font-bold tabular',
        TONES[tone],
        chosen && 'border-mark-ink bg-mark text-mark-ink dark:border-mark',
        className,
      )}
      aria-hidden
    >
      {number}
    </span>
  );
}
