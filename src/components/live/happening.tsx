'use client';

import { EyeIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Ago } from '@/components/ago';
import { CaseNumber } from '@/components/case-number';
import { after } from '@/components/cases/after';
import { Stamp } from '@/components/stamp';
import { Card, CardHeader } from '@/components/ui/card';
import { Link } from '@/i18n/navigation';
import type { CaseRow, Live } from '@/lib/api/types';
import { useText } from '@/lib/text';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import type { CommitNews, Happened } from './news';

/** How Kashif judged a commit. Most of them contain nothing, and that is said quietly. */
function Judged({ commit }: { commit: CommitNews }) {
  const t = useTranslations('live.happening');
  const { leaks, lookalikes } = commit;
  return (
    <span className="flex flex-wrap items-center gap-x-2">
      {leaks > 0 ? (
        <span className="inline-flex items-center gap-1 font-bold text-alarm">
          <EyeIcon className="size-3.5 shrink-0" aria-hidden />
          {t('leaks', { count: leaks })}
        </span>
      ) : null}
      {lookalikes > 0 ? (
        <span className="font-medium text-foreground">{t('aside', { count: lookalikes })}</span>
      ) : null}
      {leaks + lookalikes === 0 ? t('clean') : null}
    </span>
  );
}

/** Where, when, what, and how it was judged: the same four places for every row. */
function Entry({
  start,
  at,
  text,
  about,
  end,
}: {
  start: ReactNode;
  at: string;
  text: ReactNode;
  about: ReactNode;
  end: ReactNode;
}) {
  return (
    <>
      <div className="flex min-h-5 items-center gap-2 text-xs">
        {start}
        <Ago at={at} className="ms-auto whitespace-nowrap text-muted-foreground" />
      </div>
      <p className="mt-0.5 text-sm wrap-anywhere rtl:text-right" dir="auto">
        {text}
      </p>
      <div className="mt-0.5 flex flex-wrap items-center justify-between gap-x-3 text-xs text-muted-foreground">
        <span>{about}</span>
        {end}
      </div>
    </>
  );
}

function CommitEntry({ commit }: { commit: CommitNews }) {
  const t = useTranslations('live.happening');
  return (
    <Entry
      start={
        <>
          <bdi className="truncate font-mono font-semibold">{commit.repository}</bdi>
          {commit.isPublic ? <Stamp>{t('public')}</Stamp> : null}
        </>
      }
      at={commit.at}
      text={commit.message}
      about={
        <>
          <bdi>{commit.author}</bdi>
          <span aria-hidden> · </span>
          {t('files', { count: commit.files })}
        </>
      }
      end={<Judged commit={commit} />}
    />
  );
}

function CaseEntry({ row, at }: { row: CaseRow; at: string }) {
  const t = useTranslations('live.happening');
  const t2 = useText();
  const format = useFormat();
  const took = row.closedAt ? format.duration(Date.parse(row.closedAt) - Date.parse(at)) : '';
  const outcome = row.closedAt
    ? t(row.decidedBy === 'kashif' ? 'stopped' : 'closed', { time: after(took) })
    : t(row.status === 'waiting' ? 'waiting' : 'open');
  return (
    <Entry
      start={<Stamp tone="alarm">{t(row.kind === 'decoy' ? 'decoy' : 'stranger')}</Stamp>}
      at={at}
      text={
        <Link
          href={`/cases/${row.id}`}
          className="font-semibold underline decoration-input underline-offset-4 hover:decoration-foreground"
        >
          {t2(row.title)}
        </Link>
      }
      about={<CaseNumber value={row.number} />}
      end={
        <span className={cn('font-medium', row.closedAt ? 'text-safe' : 'text-foreground')}>
          {outcome}
        </span>
      }
    />
  );
}

/**
 * The commits of the last minutes and what Kashif thought of each, and between them everybody who
 * used a key that is not theirs. New rows push in at the top.
 */
export function Happening({
  live,
  happened,
  isNews,
  className,
}: {
  live: Live;
  happened: readonly Happened[];
  isNews: (at: string) => boolean;
  className?: string;
}) {
  const t = useTranslations('live.happening');
  const format = useFormat();
  return (
    <Card className={className}>
      <CardHeader
        title={t('title')}
        note={t('note', {
          commits: format.number(live.numbers.commitsScanned),
          aside: format.number(live.numbers.lookalikesSetAside),
        })}
      />
      {happened.length ? (
        <ol>
          {happened.map((item) => {
            const news = isNews(item.at);
            return (
              <li
                key={item.id}
                data-happened={'row' in item ? 'case' : 'commit'}
                data-news={news || undefined}
                className={cn('grid', news && 'animate-open')}
              >
                <div className="min-h-0 overflow-hidden">
                  <div className={cn('border-t px-4 py-2.5 sm:px-5', news && 'animate-noted')}>
                    {'row' in item ? (
                      <CaseEntry row={item.row} at={item.at} />
                    ) : (
                      <CommitEntry commit={item.commit} />
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="border-t px-4 py-4 text-sm text-muted-foreground sm:px-5">{t('none')}</p>
      )}
    </Card>
  );
}
