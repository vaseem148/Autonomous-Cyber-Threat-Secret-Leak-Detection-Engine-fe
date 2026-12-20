import { cn } from '@/lib/utils';

/** The track goes on a little behind the alarm line, so that crossing it can be seen. */
const BEYOND = 1.25;

/**
 * How likely a stranger is, from "1 to 1" at the start to the alarm line and beyond. The scale is
 * logarithmic: every block is ten times as likely as the one before. The number stands next to it.
 */
export function OddsMeter({
  logOdds,
  line,
  className,
}: {
  /** log10 of the odds, as the API sends them. */
  logOdds: number;
  line: number;
  className?: string;
}) {
  const end = line * BEYOND;
  const filled = Math.min(1, Math.max(0, logOdds) / end);
  return (
    <span
      data-odds={logOdds.toFixed(2)}
      className={cn('relative block h-1.5 rtl:-scale-x-100', className)}
      aria-hidden
    >
      <span
        className="absolute inset-0 overflow-hidden bg-border"
        style={{
          maskImage: 'linear-gradient(to right, #000 calc(100% - 1.5px), transparent 0)',
          maskSize: `${100 / end}% 100%`,
        }}
      >
        <span
          className={cn(
            'absolute inset-0 origin-left transition-[scale,background-color] duration-700 ease-out',
            logOdds >= line ? 'bg-alarm' : 'bg-foreground',
          )}
          style={{ scale: `${filled} 1` }}
        />
      </span>
      <span
        className="absolute -inset-y-1 w-0.5 -translate-x-1/2 bg-alarm"
        style={{ left: `${100 / BEYOND}%` }}
      />
    </span>
  );
}
