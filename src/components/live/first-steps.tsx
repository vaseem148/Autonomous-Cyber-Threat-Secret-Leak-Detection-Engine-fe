'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Command } from '@/components/command';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { Link } from '@/i18n/navigation';
import { SITE_URL } from '@/lib/config';

const DOWNLOAD = `curl -O ${SITE_URL}/api/cli/kashif.py`;
const RUN = `python kashif.py scan . --upload ${SITE_URL} --key YOUR_KEY`;

function Step({
  number,
  title,
  body,
  children,
}: {
  number: number;
  title: string;
  body: string;
  children: ReactNode;
}) {
  return (
    <li className="flex min-w-0 flex-col gap-3 border-t px-4 py-4 sm:px-5 lg:not-first:border-s">
      <div className="flex gap-3">
        <span
          className="grid size-6 shrink-0 place-items-center bg-bar text-xs font-bold text-background tabular"
          aria-hidden
        >
          {number}
        </span>
        <div className="min-w-0">
          <p className="font-semibold">{title}</p>
          <p className="mt-0.5 text-sm text-pretty text-muted-foreground">{body}</p>
        </div>
      </div>
      <div className="mt-auto">{children}</div>
    </li>
  );
}

/** A workspace of one's own has no keys and no commits yet: three steps to the first ones. */
export function FirstSteps() {
  const t = useTranslations('live.start');
  return (
    <Card data-empty>
      <CardHeader title={t('title')} note={t('body')} />
      <ol className="grid lg:grid-cols-3">
        <Step number={1} title={t('keyTitle')} body={t('keyBody')}>
          <Button asChild>
            <Link href="/settings?tab=keys">{t('keyAction')}</Link>
          </Button>
        </Step>
        <Step number={2} title={t('toolTitle')} body={t('toolBody')}>
          <Command>{DOWNLOAD}</Command>
        </Step>
        <Step number={3} title={t('runTitle')} body={t('runBody')}>
          <Command>{RUN}</Command>
        </Step>
      </ol>
    </Card>
  );
}
