'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowRightIcon, FileTextIcon, KeyRoundIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { CaseNumber } from '@/components/case-number';
import { Command } from '@/components/command';
import { Facts } from '@/components/facts';
import { PublicHeader } from '@/components/layout/public-header';
import { Mark } from '@/components/mark';
import { Redacted } from '@/components/redacted';
import { Stamp } from '@/components/stamp';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Link } from '@/i18n/navigation';
import { api, ApiError } from '@/lib/api/client';
import type { DecoyUse, LeakPage } from '@/lib/api/types';
import { SITE_URL } from '@/lib/config';
import { useProblem } from '@/lib/errors';
import { useText } from '@/lib/text';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';

const STEP_DELAY = 350; // between two sentences, so that they can be read one after the other

const refused = (error: unknown, status: number) =>
  error instanceof ApiError && error.status === status;

/** The line with the key: shown in full until it was used, and blacked out from then on. */
function KeyLine({
  line,
  used,
  pending,
  onUse,
}: {
  line: string;
  used: boolean;
  pending: boolean;
  onUse: () => void;
}) {
  const t = useTranslations('leak');
  const at = line.indexOf('=') + 1;
  const value = line.slice(at);
  return (
    <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2">
      <span className="min-w-0 break-all">
        {line.slice(0, at)}
        {used ? (
          <Redacted mask={`${value.slice(0, 4)}••••${value.slice(-4)}`} fresh />
        ) : (
          <Mark>{value}</Mark>
        )}
      </span>
      <Button
        variant={used ? 'outline' : 'default'}
        size="sm"
        className="font-sans"
        disabled={pending}
        onClick={onUse}
      >
        <KeyRoundIcon aria-hidden />
        {pending ? t('using') : used ? t('again') : t('use')}
      </Button>
    </span>
  );
}

function FileView({
  page,
  used,
  pending,
  onUse,
}: {
  page: LeakPage;
  used: boolean;
  pending: boolean;
  onUse: () => void;
}) {
  const t = useTranslations('leak');
  return (
    <Card aria-label={t('file', { path: page.path })}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-2.5 sm:px-5">
        <div className="flex min-w-0 flex-1 basis-60 items-center gap-2.5">
          <FileTextIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <p dir="ltr" className="min-w-0 font-mono text-sm wrap-anywhere">
            <span className="text-muted-foreground">{page.repository}/</span>
            <span className="font-semibold">{page.path}</span>
          </p>
        </div>
        <Stamp className="ms-auto">{t('public')}</Stamp>
      </header>
      <ol dir="ltr" className="py-3 text-start font-mono text-xs leading-7 sm:text-sm">
        {page.text.split('\n').map((line, index) => (
          <li key={index} className="flex items-start gap-4 px-4 sm:px-5">
            <span
              className="w-5 shrink-0 text-end text-muted-foreground tabular select-none"
              aria-hidden
            >
              {index + 1}
            </span>
            {line.includes(page.token) ? (
              <KeyLine line={line} used={used} pending={pending} onUse={onUse} />
            ) : (
              <span
                className={cn(
                  'min-w-0 wrap-anywhere',
                  line.startsWith('#') && 'text-muted-foreground',
                )}
              >
                {line || ' '}
              </span>
            )}
          </li>
        ))}
      </ol>
    </Card>
  );
}

/** What Kashif knew a moment after the key was used. */
function Noticed({ use, token, usedToday }: { use: DecoyUse; token: string; usedToday: number }) {
  const t = useTranslations('leak');
  const text = useText();
  const format = useFormat();
  const top = useRef<HTMLDivElement>(null);
  // On a phone the answer is below the file, where nobody would see it arrive.
  useEffect(() => {
    void top.current?.scrollIntoView({ block: 'nearest' });
  }, [use]);
  const time = t('milliseconds', { value: format.number(Math.max(1, use.noticedMs), 0) });
  return (
    <div ref={top} className="grid scroll-mt-4 gap-4 lg:grid-cols-5">
      <Card className="animate-rise border-t-alarm lg:col-span-2">
        <CardContent className="pt-4">
          <Stamp tone="alarm">{t('alarm')}</Stamp>
          <p className="mt-3 text-2xl display sm:text-3xl">{t('after', { time })}</p>
          <h2 className="mt-5 mb-2 text-sm font-semibold">{t('you')}</h2>
          <Facts
            items={[
              { label: t('network'), value: <bdi className="font-mono">{use.network}</bdi> },
              { label: t('program'), value: use.browser },
              { label: t('case'), value: <CaseNumber value={use.caseNumber} /> },
            ]}
          />
          <p className="mt-2 text-xs text-pretty text-muted-foreground">{t('privacy')}</p>
        </CardContent>
      </Card>
      <Card className="animate-rise lg:col-span-3">
        <CardHeader title={t('told')} note={t('today', { count: usedToday + 1 })} />
        <ol className="border-t">
          {use.steps.map((step, index) => (
            <li
              key={index}
              className="flex animate-rise gap-3 border-b px-4 py-3 text-sm sm:px-5"
              style={{ animationDelay: `${(index + 1) * STEP_DELAY}ms` }}
            >
              <span className="w-4 shrink-0 font-mono text-muted-foreground tabular" aria-hidden>
                {index + 1}
              </span>
              <span className="min-w-0 text-pretty wrap-anywhere">{text(step)}</span>
            </li>
          ))}
        </ol>
        <CardContent className="pt-4">
          <Button asChild>
            <Link href={`/cases/${use.caseId}`}>
              {t('openCase')}
              <ArrowRightIcon className="rtl:-scale-x-100" aria-hidden />
            </Link>
          </Button>
        </CardContent>
      </Card>
      <Card className="lg:col-span-5">
        <div className="grid gap-x-10 gap-y-5 px-4 py-4 sm:px-5 lg:grid-cols-2">
          <div>
            <h2 className="text-base font-bold">{t('why')}</h2>
            <p className="mt-1 text-sm text-pretty text-muted-foreground">{t('whyBody')}</p>
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold">{t('terminal')}</h2>
            <p className="mt-1 mb-2 text-sm text-pretty text-muted-foreground">
              {t('terminalBody')}
            </p>
            <Command>{`curl ${SITE_URL}/api/trap/${token}`}</Command>
          </div>
        </div>
      </Card>
    </div>
  );
}

/** A file in a public repository, a key in it, and a button. Everything else follows from the use. */
export function LeakView() {
  const t = useTranslations('leak');
  const problem = useProblem();
  const page = useQuery({
    queryKey: ['leak'],
    queryFn: ({ signal }) => api<LeakPage>('/leak', { signal }),
    staleTime: Infinity,
    retry: false,
  });
  const use = useMutation({
    mutationFn: (token: string) => api<DecoyUse>('/leak/use', { method: 'POST', body: { token } }),
  });

  return (
    <>
      <PublicHeader />
      <main className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-10 sm:px-6">
        <div className="mb-2">
          <p className="flex flex-wrap items-center gap-2">
            <Stamp>{t('eyebrow')}</Stamp>
            <Stamp tone="quiet">{t('simulated')}</Stamp>
          </p>
          <h1 className="mt-4 text-3xl display sm:text-5xl">{t('title')}</h1>
          <p className="mt-4 max-w-2xl text-pretty text-muted-foreground sm:text-lg">
            {t('subtitle')}
          </p>
        </div>
        {page.data ? (
          <>
            <FileView
              page={page.data}
              used={use.data !== undefined}
              pending={use.isPending}
              onUse={() => use.mutate(page.data.token)}
            />
            {use.error ? (
              <p role="alert" className="text-sm font-medium text-alarm">
                {refused(use.error, 429) ? t('tooOften') : problem(use.error)}
              </p>
            ) : null}
            <div aria-live="polite">
              {use.data ? (
                <Noticed use={use.data} token={page.data.token} usedToday={page.data.usedToday} />
              ) : null}
            </div>
          </>
        ) : page.isPending ? (
          <LoadingBlock rows={5} />
        ) : refused(page.error, 404) ? (
          <EmptyState title={t('building')} />
        ) : (
          <ErrorState error={page.error} onRetry={() => void page.refetch()} />
        )}
      </main>
    </>
  );
}
