'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Ago } from '@/components/ago';
import { LoadingBlock, QueryView } from '@/components/states';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  SheetContent,
} from '@/components/ui/dialog';
import { api } from '@/lib/api/client';
import type { Decoy, DecoyHit } from '@/lib/api/types';
import { useFresh } from '@/lib/hooks/use-fresh';
import { wsKey } from '@/lib/queries';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';

/** Who used a decoy: a button that opens the list at the side. */
export function Hits({ decoy }: { decoy: Decoy }) {
  const t = useTranslations('decoys');
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" data-action="show-hits">
          {t('show')}
        </Button>
      </DialogTrigger>
      <SheetContent className="max-w-md">
        <div className="border-b py-4 ps-5 pe-12">
          <DialogTitle>
            <bdi>{decoy.name}</bdi>
          </DialogTitle>
          <DialogDescription className="mt-1">{t('hits.note')}</DialogDescription>
        </div>
        <HitList id={decoy.id} />
      </SheetContent>
    </Dialog>
  );
}

function HitList({ id }: { id: string }) {
  const { workspaceId } = useWorkspace();
  // Below "decoys", so that a use that happens now refreshes this list too.
  const query = useQuery({
    queryKey: wsKey(workspaceId, 'decoys', id, 'hits'),
    queryFn: ({ signal }) => api<DecoyHit[]>(`/decoys/${id}/hits`, { signal }),
  });
  return (
    <div className="flex-1 scrollbar-thin overflow-y-auto">
      <QueryView query={query} loading={<LoadingBlock className="p-5" />}>
        {(hits) => <List hits={hits} />}
      </QueryView>
    </div>
  );
}

function List({ hits }: { hits: readonly DecoyHit[] }) {
  const t = useTranslations('decoys.hits');
  const format = useFormat();
  const fresh = useFresh(hits.map((hit) => hit.id));
  return (
    <ul className="divide-y text-sm">
      {hits.map((hit) => (
        <li
          key={hit.id}
          data-hit={hit.id}
          className={cn('px-5 py-3', fresh.has(hit.id) && 'animate-noted')}
        >
          <p className="flex flex-wrap items-baseline justify-between gap-x-4">
            <time dateTime={hit.at} className="font-medium">
              {format.dateTime(hit.at)}
            </time>
            <Ago at={hit.at} className="text-xs text-muted-foreground" />
          </p>
          <dl className="mt-1.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-0.5 text-muted-foreground">
            <dt>{t('from')}</dt>
            <dd className="text-foreground">
              <bdi className="font-mono wrap-anywhere" dir="ltr">
                {hit.network}
              </bdi>
            </dd>
            <dt>{t('program')}</dt>
            <dd className="text-foreground">
              <bdi className="wrap-anywhere" dir="ltr">
                {hit.agent}
              </bdi>
            </dd>
          </dl>
        </li>
      ))}
    </ul>
  );
}
