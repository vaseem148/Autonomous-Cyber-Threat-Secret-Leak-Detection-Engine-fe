'use client';

import { ArrowRightIcon, type LucideIcon, VenetianMaskIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Command } from '@/components/command';
import { PublicHeader } from '@/components/layout/public-header';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import { SITE_URL } from '@/lib/config';
import { cn } from '@/lib/utils';
import { HowItWorks } from './how-it-works';
import { Scanner } from './scanner';

/** The one nobody knows: a moment after the page opens, a bar slides over the word. */
const unknown = (word: ReactNode) => (
  <span className="relative inline-block whitespace-nowrap">
    <span className="animate-vanish" style={{ animationDelay: '1400ms' }}>
      {word}
    </span>
    <span
      className="absolute inset-x-0 top-[0.1em] bottom-[0.1em] origin-left animate-cover bg-bar rtl:top-[0.3em] rtl:bottom-[0.16em] rtl:origin-right"
      style={{ animationDelay: '900ms', animationDuration: '500ms' }}
      aria-hidden
    />
  </span>
);

function Tool() {
  const t = useTranslations('landing.tool');
  const commands = [
    { key: 'download', text: `curl -O ${SITE_URL}/api/cli/kashif.py` },
    { key: 'run', text: 'python kashif.py scan .' },
  ] as const;
  return (
    <section className="grid gap-x-10 gap-y-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div>
        <h2 className="text-2xl display">{t('title')}</h2>
        <p className="mt-2.5 max-w-md text-pretty text-muted-foreground">{t('body')}</p>
      </div>
      <dl className="grid content-start gap-4 sm:grid-cols-2">
        {commands.map(({ key, text }) => (
          <div key={key} className="min-w-0">
            <dt className="mb-1.5 text-sm font-semibold">{t(key)}</dt>
            <dd>
              <Command>{text}</Command>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** A large link. The first one is covered like everything that is chosen, the other on hover. */
function Door({
  href,
  icon: Icon,
  title,
  body,
  filled = false,
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  body: string;
  filled?: boolean;
}) {
  return (
    <Link
      href={href}
      data-door={href}
      className={cn(
        'group flex items-start gap-4 rounded-md border border-foreground p-5 transition-colors sm:p-6',
        filled
          ? 'bg-bar text-background hover:bg-bar/85'
          : 'bg-card hover:bg-bar hover:text-background',
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-xl font-bold">{title}</span>
        <span
          className={cn(
            'mt-1.5 block text-sm text-pretty',
            filled
              ? 'text-background/80'
              : 'text-muted-foreground transition-colors group-hover:text-background/80',
          )}
        >
          {body}
        </span>
      </span>
      <Icon
        className={cn('mt-1 size-5 shrink-0', Icon === ArrowRightIcon && 'rtl:-scale-x-100')}
        aria-hidden
      />
    </Link>
  );
}

export function LandingView() {
  const t = useTranslations('landing');
  const tn = useTranslations('nav');
  return (
    <>
      <PublicHeader>
        <Button variant="outline" size="sm" className="ms-1.5" asChild>
          <Link href="/login">{tn('login')}</Link>
        </Button>
      </PublicHeader>
      <main className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-x-10 gap-y-4 pt-9 pb-7 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_23rem] lg:items-end">
          <h1 className="text-[2rem] display sm:text-5xl lg:text-[3.5rem]">
            {t.rich('title', { who: unknown })}
          </h1>
          <p className="max-w-xl text-pretty text-muted-foreground lg:pb-1">{t('body')}</p>
        </div>
        <Scanner />
        <div className="space-y-16 pt-16 pb-14 sm:space-y-20 sm:pt-20">
          <HowItWorks />
          <Tool />
          <div className="grid gap-3 sm:grid-cols-2">
            <Door
              href="/leak"
              icon={VenetianMaskIcon}
              title={t('doors.thief')}
              body={t('doors.thiefBody')}
              filled
            />
            <Door
              href="/login"
              icon={ArrowRightIcon}
              title={t('doors.demo')}
              body={t('doors.demoBody')}
            />
          </div>
        </div>
      </main>
      <footer className="border-t">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-muted-foreground sm:px-6">
          {t('footer')}
        </p>
      </footer>
    </>
  );
}
