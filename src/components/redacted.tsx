'use client';

import { useLocale, useTranslations } from 'next-intl';
import { formatList } from '@/lib/format';
import { cn } from '@/lib/utils';

/**
 * The two ends of a masked secret: "ghp_••••3kQ9" -> ["ghp_", "3kQ9"]. Some masks have no last part.
 * A text without dots is not a mask and may be a secret by mistake, so nothing of it is shown.
 */
export function splitMask(mask: string): readonly [string, string] {
  const parts = /^([^•●*…]*)[•●*…]+([^•●*…]*)$/u.exec(mask.trim());
  return parts ? [parts[1], parts[2]] : ['', ''];
}

/**
 * A secret the way Kashif shows it: first characters, a black bar, last characters. It takes the
 * size of the text around it. `fresh` slides the bar over the value, for a secret found just now.
 */
export function Redacted({
  mask,
  fresh = false,
  className,
}: {
  mask: string;
  fresh?: boolean;
  className?: string;
}) {
  const t = useTranslations('signs');
  const locale = useLocale();
  const [start, end] = splitMask(mask);
  // "ghp_" is read as "ghp": a screen reader would say the underscore.
  const spoken = [start.replace(/[_-]+$/, ''), t('hidden'), end].filter(Boolean);
  return (
    <span
      dir="ltr"
      data-redacted={mask}
      className={cn('inline-block font-mono whitespace-nowrap', className)}
    >
      <span aria-hidden>
        {start}
        <span
          className={cn(
            'relative inline-block h-[1.15em] w-[4.4em] overflow-hidden bg-bar align-[-0.22em]',
            start && 'ms-[0.15em]',
            end && 'me-[0.15em]',
            fresh && 'animate-under',
          )}
        >
          {fresh ? (
            <span data-fresh className="absolute inset-0 origin-left animate-cover bg-bar" />
          ) : null}
        </span>
        {end}
      </span>
      <span className="sr-only select-none">{formatList(spoken, locale)}</span>
    </span>
  );
}
