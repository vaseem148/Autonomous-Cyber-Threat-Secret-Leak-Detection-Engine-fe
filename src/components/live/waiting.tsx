'use client';

import { useTranslations } from 'next-intl';
import { Ago } from '@/components/ago';
import { CaseNumber } from '@/components/case-number';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { Link } from '@/i18n/navigation';
import type { Live } from '@/lib/api/types';
import { useText } from '@/lib/text';
import { useWorkspace } from '@/lib/workspace';

const MOST = 4;

/** What Kashif may not decide alone, with what it would do. */
export function Waiting({ live, className }: { live: Live; className?: string }) {
  const t = useTranslations('live.waiting');
  const t2 = useText();
  const { canEdit } = useWorkspace();
  const cases = live.cases.filter((row) => row.status === 'waiting').slice(0, MOST);
  return (
    <Card className={className}>
      <CardHeader title={t('title')} />
      {cases.length ? (
        <ul>
          {cases.map((row) => (
            <li key={row.id} data-waiting={row.number} className="border-t px-4 py-3 sm:px-5">
              <p className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                <CaseNumber value={row.number} />
                <Ago at={row.openedAt} />
              </p>
              <p className="mt-1 text-sm font-semibold text-pretty wrap-anywhere">
                {t2(row.title)}
              </p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <p className="min-w-0 flex-1 basis-32 text-sm text-pretty">
                  {row.waitingFor ? t('proposes', { action: t(row.waitingFor) }) : null}
                </p>
                <Button size="sm" variant={canEdit ? 'default' : 'outline'} asChild>
                  <Link href={`/cases/${row.id}`}>
                    {canEdit ? t('decide') : t('look')}
                    <span className="sr-only">: {t2(row.title)}</span>
                  </Link>
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="border-t px-4 py-4 text-sm sm:px-5">
          <p className="font-medium">{t('none')}</p>
          <p className="mt-0.5 text-pretty text-muted-foreground">{t('noneBody')}</p>
        </div>
      )}
      {live.numbers.waiting > cases.length ? (
        <p className="border-t px-4 py-1 sm:px-5">
          <Button variant="link" size="sm" asChild>
            <Link href="/cases?status=waiting">{t('all', { count: live.numbers.waiting })}</Link>
          </Button>
        </p>
      ) : null}
    </Card>
  );
}
