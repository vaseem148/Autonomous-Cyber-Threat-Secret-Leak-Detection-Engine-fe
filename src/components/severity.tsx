import { useTranslations } from 'next-intl';
import type { SeverityLevel } from '@/lib/api/types';
import { cn } from '@/lib/utils';

const LEVELS: readonly SeverityLevel[] = ['low', 'medium', 'high', 'critical'];
const COLOR: Record<SeverityLevel, string> = {
  low: 'text-muted-foreground',
  medium: 'text-foreground',
  high: 'text-alarm',
  critical: 'text-alarm',
};

/** How bad it is: one to four blocks and the word. */
export function Severity({ level, className }: { level: SeverityLevel; className?: string }) {
  const t = useTranslations('severity');
  const filled = LEVELS.indexOf(level) + 1;
  return (
    <span
      data-severity={level}
      className={cn(
        'inline-flex items-center gap-2 align-bottom text-sm font-medium whitespace-nowrap',
        className,
      )}
    >
      <span className={cn('flex shrink-0 items-end gap-0.5', COLOR[level])} aria-hidden>
        {LEVELS.map((name, index) => (
          <span
            key={name}
            className={cn('w-1', index < filled ? 'bg-current' : 'bg-border')}
            style={{ height: 5 + index * 3 }}
          />
        ))}
      </span>
      {t(level)}
    </span>
  );
}
