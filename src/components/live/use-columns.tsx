import { cn } from '@/lib/utils';

const STEP = 5;
const WIDTH = 3.6;
const HEIGHT = 26;
/** A single call of a stranger must be seen next to ten thousand ordinary ones. */
const LEAST = 3;

/** Who used a key, hour by hour: users we know in grey, strangers in vermilion on top of them. */
export function UseColumns({
  calls,
  strangers,
  className,
}: {
  calls: readonly number[];
  strangers: readonly number[];
  className?: string;
}) {
  const most = Math.max(1, ...calls.map((known, hour) => known + (strangers[hour] ?? 0)));
  const high = (amount: number) =>
    amount > 0 ? Math.max(LEAST / 2, (amount / most) * (HEIGHT - LEAST)) : 0;
  const bar = (hour: number, bottom: number, height: number) =>
    `M${hour * STEP} ${(HEIGHT - bottom).toFixed(1)}h${WIDTH}v${(-height).toFixed(1)}h${-WIDTH}z`;
  const known = calls.map((amount, hour) => (amount > 0 ? bar(hour, 0, high(amount)) : ''));
  const unknown = strangers.map((amount, hour) =>
    amount > 0 ? bar(hour, high(calls[hour] ?? 0), Math.max(LEAST, high(amount))) : '',
  );
  return (
    <svg
      viewBox={`0 0 ${calls.length * STEP - (STEP - WIDTH)} ${HEIGHT + 1}`}
      preserveAspectRatio="none"
      className={cn('block h-7 w-full', className)}
      aria-hidden
    >
      <path d={`M0 ${HEIGHT + 0.5}H${calls.length * STEP}`} stroke="var(--border)" />
      <path d={known.join('')} fill="var(--plain)" />
      <path d={unknown.join('')} fill="var(--alarm)" />
    </svg>
  );
}
