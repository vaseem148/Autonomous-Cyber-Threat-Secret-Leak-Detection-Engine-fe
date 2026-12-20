'use client';

import { ArrowLeftIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Ago } from '@/components/ago';
import { CaseNumber } from '@/components/case-number';
import { Redacted } from '@/components/redacted';
import { Severity } from '@/components/severity';
import { Link } from '@/i18n/navigation';
import type { Case } from '@/lib/api/types';
import { useText } from '@/lib/text';
import { useFormat } from '@/lib/use-format';
import { after } from './after';
import { KindStamps, StatusStamp } from './case-signs';
import { evidenceOf } from './timeline';

/** The first lines of the file: number, stamps, title, and the facts as boxes of a form. */
export function CaseHead({ item }: { item: Case }) {
  const t = useTranslations('cases');
  const t2 = useText();
  const format = useFormat();
  const kind = item.secret?.name ?? item.credential?.ruleName;
  return (
    <header className="mb-5">
      <Link
        href="/cases"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground pointer-coarse:min-h-10"
      >
        <ArrowLeftIcon className="size-4 rtl:rotate-180" aria-hidden />
        {t('back')}
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <CaseNumber value={item.number} className="me-1 text-sm font-bold" />
        <KindStamps item={item} />
        <StatusStamp status={item.status} />
      </div>
      <h1 className="mt-2 text-2xl display">{t2(item.title)}</h1>
      <dl className="mt-4 flex flex-wrap gap-px rounded-md border bg-border">
        {item.mask ? (
          <Box label={t('secret')} hint={kind ? t2(kind) : null}>
            <Redacted mask={item.mask} className="max-sm:text-sm" />
          </Box>
        ) : null}
        <Box label={t('severity')}>
          <Severity level={item.severity} className="text-base font-bold" />
        </Box>
        <Box
          label={t('opened')}
          hint={
            item.closedAt ? (
              t('ago', {
                duration: after(
                  format.duration(Date.parse(item.closedAt) - Date.parse(item.openedAt)),
                ),
              })
            ) : (
              <Ago at={item.openedAt} />
            )
          }
        >
          {format.date(item.openedAt)} {format.time(item.openedAt)}
        </Box>
        <Worth item={item} />
        <Evidence item={item} />
      </dl>
    </header>
  );
}

/** Two in a row on a phone, then three, then all. The last row is always filled. */
function Box({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-w-0 grow basis-[45%] bg-card px-3 py-2.5 sm:basis-[30%] sm:px-4 xl:basis-0">
      <dt className="caps text-muted-foreground">{label}</dt>
      <dd className="mt-1">
        <span className="block font-bold tabular">{children}</span>
        {hint ? <span className="block text-xs text-muted-foreground">{hint}</span> : null}
      </dd>
    </div>
  );
}

function Worth({ item }: { item: Case }) {
  const t = useTranslations('cases');
  const format = useFormat();
  if (item.kind === 'decoy') {
    return (
      <Box label={t('worth')} hint={t('nothingLostHint')}>
        {t('nothingLost')}
      </Box>
    );
  }
  const known = item.valueAtRisk !== null;
  return (
    <Box label={t('worth')} hint={t(known ? 'worthHint' : 'notKnownHint')}>
      {known ? format.moneyShort(item.valueAtRisk) : t('notKnown')}
    </Box>
  );
}

function Evidence({ item }: { item: Case }) {
  const t = useTranslations('cases');
  const tc = useTranslations('common');
  const format = useFormat();
  if (item.kind === 'decoy') return null;
  const odds = evidenceOf(item);
  const over = item.status === 'closed';
  const hint =
    odds === null
      ? 'notKnownHint'
      : odds === 0
        ? over
          ? 'noStrangerHintThen'
          : 'noStrangerHint'
        : over
          ? 'evidenceHintThen'
          : 'evidenceHint';
  return (
    <Box label={t('evidence')} hint={t(hint)}>
      {odds === null
        ? t('notKnown')
        : odds === 0
          ? over
            ? tc('none')
            : t('noStranger')
          : format.odds(odds)}
    </Box>
  );
}
