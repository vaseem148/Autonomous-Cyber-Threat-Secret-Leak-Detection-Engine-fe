'use client';

import { useTranslations } from 'next-intl';
import { memo } from 'react';
import { Mark } from '@/components/mark';
import { Redacted } from '@/components/redacted';
import { Stamp } from '@/components/stamp';
import { Link } from '@/i18n/navigation';
import type { CaseRow, CredentialRow } from '@/lib/api/types';
import { formatCaseNumber } from '@/lib/format';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { QUIET } from './news';
import { OddsMeter } from './odds-meter';
import { UseColumns } from './use-columns';

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/**
 * One key of the company: who used it in the last 24 hours and how likely a stranger is. When the
 * odds cross the alarm line, the tile gets a vermilion frame with the word on it. The word sits on
 * the frame and takes no room, so the wall stays still in that moment. After the case is closed the
 * frame stays for a day, in the colour of the outcome.
 */
export const KeyTile = memo(function KeyTile({
  credential,
  logOdds,
  line,
  closed,
  watched = false,
  className,
}: {
  credential: CredentialRow;
  logOdds: number;
  line: number;
  /** A case about this key that was closed during the last day. */
  closed: CaseRow | null;
  /** The visitor has just set a thief on it. */
  watched?: boolean;
  className?: string;
}) {
  const t = useTranslations('live.wall');
  const format = useFormat();
  const { name } = credential;
  const alarm = logOdds >= line;
  // A new alarm has nothing to do with a case that is over.
  const past = alarm ? null : closed;
  const stopped = past?.decidedBy === 'kashif';
  const caseId = credential.caseId ?? past?.id;
  const caseNumber = credential.caseNumber ?? past?.number;
  const sign = alarm ? t('stranger') : stopped ? t('stopped') : past ? t('closed') : null;
  const shown = watched ? <Mark className="px-[0.15em]">{name}</Mark> : name;
  return (
    <li
      data-key={credential.key}
      data-alarm={alarm || undefined}
      data-watched={watched || undefined}
      className={cn(
        'relative flex min-w-0 flex-col border-e border-b p-3 transition-[background-color,box-shadow] duration-300',
        alarm && 'z-1 bg-alarm-soft inset-ring-2 inset-ring-alarm',
        !alarm && sign && 'z-1 inset-ring',
        stopped ? 'inset-ring-safe' : !alarm && 'inset-ring-input',
        caseId && !alarm && 'hover:bg-muted',
        className,
      )}
    >
      {sign ? (
        <Stamp
          key={sign}
          tone={alarm ? 'alarm' : stopped ? 'safe' : 'quiet'}
          className={cn(
            'absolute start-2 -top-2.5 animate-rise bg-card',
            alarm && 'bg-alarm text-alarm-ink',
            stopped && 'bg-safe text-safe-ink',
          )}
        >
          {sign}
          {caseNumber ? <span className="font-mono">{formatCaseNumber(caseNumber)}</span> : null}
        </Stamp>
      ) : null}
      {/* Names are English in both languages: cut at their own end, aligned with the page. */}
      <p dir="auto" className="truncate text-sm font-semibold rtl:text-right" title={name}>
        {caseId ? (
          <Link
            href={`/cases/${caseId}`}
            className="underline decoration-input underline-offset-4 outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring"
          >
            {shown}
            {caseNumber ? (
              <span className="sr-only">
                {' '}
                {t('opens', { number: formatCaseNumber(caseNumber) })}
              </span>
            ) : null}
          </Link>
        ) : (
          shown
        )}
      </p>
      <p className="flex min-h-5 items-center justify-between gap-2 text-xs text-muted-foreground">
        <bdi className="truncate">{credential.team}</bdi>
        {credential.status === 'rotating' ? <Stamp tone="quiet">{t('rotating')}</Stamp> : null}
      </p>
      <Redacted mask={credential.mask} className="mt-1 max-w-full overflow-hidden text-xs" />
      <UseColumns calls={credential.calls} strangers={credential.strangers} className="mt-2" />
      <p className="sr-only">
        {t('used', {
          known: format.number(sum(credential.calls)),
          strangers: format.number(sum(credential.strangers)),
        })}
      </p>
      <OddsMeter logOdds={logOdds} line={line} className="mt-2.5" />
      <p className="mt-2 flex min-h-5 items-center justify-between gap-2 text-xs">
        <span
          className={cn(
            'whitespace-nowrap tabular',
            logOdds <= QUIET ? 'text-muted-foreground' : 'font-semibold',
            alarm && 'font-bold text-alarm',
          )}
        >
          <span className="sr-only">{t('odds')} </span>
          {logOdds <= QUIET ? t('quiet') : format.odds(logOdds)}
        </span>
        {credential.leaked ? <Stamp>{t('leaked')}</Stamp> : null}
      </p>
    </li>
  );
});
