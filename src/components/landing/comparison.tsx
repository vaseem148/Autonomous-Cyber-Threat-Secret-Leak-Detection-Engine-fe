'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import type { Finding } from '@/lib/api/types';
import { cn } from '@/lib/utils';
import { Chip } from './chip';

const countOf = (findings: readonly Finding[], test: (finding: Finding) => boolean) =>
  findings.filter(test).length;

const isSecret = (finding: Finding) => finding.verdict !== 'ignored';

function Side({
  label,
  result,
  chips,
  notes,
  className,
}: {
  label: string;
  result: string;
  chips: ReactNode;
  notes: readonly string[];
  className?: string;
}) {
  return (
    <div className={cn('min-w-0 px-4 py-3.5 sm:px-5', className)}>
      <p className="caps text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-2xl font-bold tracking-tight tabular">{result}</p>
      <div className="mt-2 flex flex-wrap gap-1">{chips}</div>
      <p className="mt-2 text-xs text-pretty text-muted-foreground">{notes.join(' ')}</p>
    </div>
  );
}

/**
 * The same text seen by a plain list of patterns and by Kashif. The numbers are those of the text
 * and of the list below, so it can be read who was right about what.
 */
export function Comparison({ findings }: { findings: readonly Finding[] }) {
  const t = useTranslations('landing.compare');
  const missed = countOf(findings, (finding) => isSecret(finding) && !finding.regexHit);
  const review = countOf(findings, (finding) => finding.verdict === 'review');
  const aside = countOf(findings, (finding) => !isSecret(finding));
  const alarms = countOf(findings, (finding) => finding.regexHit);
  const wrong = countOf(findings, (finding) => finding.regexHit && !isSecret(finding));
  return (
    <div className="grid grid-cols-2" data-compare>
      <Side
        label={t('patterns')}
        result={t('alarms', { count: alarms })}
        chips={findings.map((finding, index) => (
          <Chip
            key={index}
            number={index + 1}
            tone={finding.regexHit ? 'raised' : isSecret(finding) ? 'missed' : 'nothing'}
          />
        ))}
        notes={[
          ...(wrong ? [t(wrong === alarms ? 'allWrong' : 'wrong', { count: wrong })] : []),
          ...(missed ? [t('missed', { count: missed })] : []),
        ]}
      />
      <Side
        className="border-s"
        label={t('kashif')}
        result={t('leaks', { count: countOf(findings, (finding) => finding.verdict === 'leak') })}
        chips={findings.map((finding, index) => (
          <Chip key={index} number={index + 1} tone={finding.verdict} />
        ))}
        notes={[
          ...(review ? [t('review', { count: review })] : []),
          ...(aside ? [t('aside', { count: aside })] : []),
        ]}
      />
    </div>
  );
}
