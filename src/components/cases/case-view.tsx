'use client';

import { EvidenceChart } from '@/components/credential/evidence-chart';
import { OpensGraph } from '@/components/credential/opens-graph';
import { Users } from '@/components/credential/users';
import { LoadingBlock, QueryView } from '@/components/states';
import type { Case, Credential } from '@/lib/api/types';
import { useOne } from '@/lib/queries';
import { useWorkspace } from '@/lib/workspace';
import { CaseHead } from './case-head';
import { DecisionCard } from './decision-card';
import { FindingCard } from './finding-card';
import { SummaryCard } from './summary-card';
import { TimelineCard } from './timeline-card';
import { WaitChart } from './wait-chart';

/** One case: what happened, what Kashif proposes, what was done, and what it knows about the key. */
export function CaseView({ id }: { id: string }) {
  const query = useOne<Case>('case', '/cases', id);
  return (
    <QueryView query={query} loading={<LoadingBlock rows={8} />}>
      {(item) => (
        <article
          data-case={item.number}
          className="grid grid-cols-1 gap-x-5 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_25rem]"
        >
          <div className="lg:col-span-2">
            <CaseHead item={item} />
          </div>
          <div className="min-w-0 space-y-5">
            <SummaryCard item={item} />
            <DecisionCard item={item} />
            {item.plan ? <WaitChart plan={item.plan} /> : null}
            <TimelineCard item={item} />
          </div>
          <div className="min-w-0 space-y-5 max-lg:mt-5">
            <FindingCard item={item} />
            {item.credential ? <KeyCards id={item.credential.id} caseId={item.id} /> : null}
          </div>
        </article>
      )}
    </QueryView>
  );
}

/** What the key opens and who is on it. Without the vault nobody knows either. */
function KeyCards({ id, caseId }: { id: string; caseId: string }) {
  const { canEdit } = useWorkspace();
  const query = useOne<Credential>('credential', '/credentials', id);
  return (
    <QueryView query={query}>
      {(key) => (
        <div className="space-y-5">
          <OpensGraph opens={key.opens} />
          <EvidenceChart points={key.evidence} line={key.alarmLine} now={key.logOdds ?? 0} />
          <Users actors={key.actors} canEdit={canEdit} caseId={caseId} />
        </div>
      )}
    </QueryView>
  );
}
