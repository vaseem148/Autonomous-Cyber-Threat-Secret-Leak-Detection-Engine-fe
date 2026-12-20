import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';

/** A black bar, pushed aside: it lifts off the yellow mark that it covered. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('size-7 shrink-0', className)} aria-hidden>
      <path d="M1 15H27.5V26H1Z" fill="var(--mark)" />
      <path d="M2.9 16.1 7 5.9 31.6 15.8 27.5 26Z" fill="currentColor" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  const t = useTranslations('common');
  return (
    <span className={cn('inline-flex items-center gap-2 text-lg display leading-none', className)}>
      <LogoMark />
      {t('product')}
    </span>
  );
}
