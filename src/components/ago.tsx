'use client';

import { useClockText } from '@/lib/clock';
import { useFormat } from '@/lib/use-format';

/** "3 hours ago" on the clock of the workspace. The exact time is in the title. */
export function Ago({ at, className }: { at: string; className?: string }) {
  const format = useFormat();
  const exact = format.dateTime(at);
  // Empty until the clock is known; then the exact time is the better answer. New data can be a moment
  // ahead of the clock on the page, but nothing that happened lies in the future.
  const ago = useClockText((now) => format.relative(at, Math.max(now, Date.parse(at))));
  return (
    <time dateTime={at} title={exact} className={className}>
      {ago || exact}
    </time>
  );
}
