'use client';

import { useTranslations } from 'next-intl';
import { Stamp, type StampTone } from '@/components/stamp';
import type { CaseRow, CaseStatus } from '@/lib/api/types';
import { useWorkspace } from '@/lib/workspace';

const TONES: Record<CaseStatus, StampTone> = {
  waiting: 'wait',
  working: 'ink',
  open: 'ink',
  closed: 'quiet',
};

/** Where a case stands. Who cannot decide reads that somebody else has to. */
export function StatusStamp({ status, className }: { status: CaseStatus; className?: string }) {
  const t = useTranslations('cases');
  const { canEdit } = useWorkspace();
  const word = status === 'waiting' ? (canEdit ? 'forYou' : 'forOthers') : status;
  return (
    <Stamp tone={TONES[status]} data-status={status} className={className}>
      {t(`status.${word}`)}
    </Stamp>
  );
}

/** What the case is about. A leak that a stranger has found gets a second stamp. */
export function KindStamps({ item }: { item: Pick<CaseRow, 'kind' | 'alarmAt'> }) {
  const t = useTranslations('cases');
  return (
    <>
      {item.kind === 'stranger' ? null : <Stamp>{t(`kind.${item.kind}`)}</Stamp>}
      {item.kind === 'stranger' || item.alarmAt ? (
        <Stamp tone="alarm">{t('kind.stranger')}</Stamp>
      ) : null}
    </>
  );
}

/** Kashif has a name in each language. People are written as they write themselves. */
export function useWho() {
  const t = useTranslations('common');
  return (by: string) => (by === 'kashif' ? t('product') : by);
}
