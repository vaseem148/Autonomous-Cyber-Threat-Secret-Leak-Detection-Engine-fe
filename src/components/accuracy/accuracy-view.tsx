'use client';

import { CrosshairIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { EmptyState, LoadingBlock, PageHeader, QueryView } from '@/components/states';
import type { Accuracy } from '@/lib/api/types';
import { useWs } from '@/lib/queries';
import { useWorkspace } from '@/lib/workspace';
import { AlarmReport } from './alarms';
import { DecisionReport } from './decisions';
import { ScannerReport } from './scanner';

/** Kashif against the truth and against two common habits, one question after the other. */
export function AccuracyView() {
  const t = useTranslations('accuracy');
  const { workspace } = useWorkspace();
  const query = useWs<Accuracy>('accuracy', '/accuracy', { enabled: workspace.isSimulated });
  return (
    <>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      {workspace.isSimulated ? (
        <QueryView query={query} loading={<LoadingBlock rows={10} />}>
          {(accuracy) => (
            <>
              <ScannerReport scanner={accuracy.scanner} />
              <AlarmReport alarms={accuracy.alarms} />
              <DecisionReport accuracy={accuracy} />
              <p className="mt-8 border-t pt-3 text-xs text-muted-foreground">{t('author')}</p>
            </>
          )}
        </QueryView>
      ) : (
        <EmptyState icon={CrosshairIcon} title={t('ownTitle')} body={t('ownBody')} />
      )}
    </>
  );
}
