'use client';

import { LanguagesIcon, MoonIcon, SunIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { usePathname, useRouter } from '@/i18n/navigation';
import { useRealtime } from '@/lib/realtime';
import { cn } from '@/lib/utils';

export function LocaleSwitcher({ className, compact }: { className?: string; compact?: boolean }) {
  const t = useTranslations('common');
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const next = locale === 'ar' ? 'en' : 'ar';
  return (
    <Button
      variant="ghost"
      size={compact ? 'icon' : 'default'}
      className={className}
      lang={next}
      data-locale-switch={next}
      title={t('language')}
      aria-label={compact ? t('language') : undefined}
      onClick={() => router.replace(`${pathname}${window.location.search}`, { locale: next })}
    >
      <LanguagesIcon aria-hidden className={compact ? undefined : 'max-sm:hidden'} />
      {compact ? null : t('language')}
    </Button>
  );
}

export function ThemeToggle({ className }: { className?: string }) {
  const t = useTranslations('common');
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <Button
      variant="ghost"
      size="icon"
      className={className}
      data-action="theme"
      aria-label={t('theme')}
      title={t('theme')}
      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
    >
      <SunIcon className="dark:hidden" aria-hidden />
      <MoonIcon className="hidden dark:block" aria-hidden />
    </Button>
  );
}

/** A full block while messages arrive, an empty one while they do not. The word says the same. */
export function LiveIndicator({ className }: { className?: string }) {
  const t = useTranslations('connection');
  const { status } = useRealtime();
  return (
    <span
      role="status"
      data-live={status}
      title={t(`${status}Hint`)}
      className={cn(
        'inline-flex items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground',
        className,
      )}
    >
      <span
        className={cn(
          'size-2 border border-foreground',
          status === 'live' && 'bg-foreground',
          status === 'connecting' && 'animate-pulse',
        )}
        aria-hidden
      />
      {t(status)}
    </span>
  );
}
