'use client';

import { MagnetIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Ago } from '@/components/ago';
import { Command } from '@/components/command';
import { ConfirmButton } from '@/components/confirm';
import { EmptyState, PageHeader, QueryView, Stat } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Link } from '@/i18n/navigation';
import { api } from '@/lib/api/client';
import type { Decoy } from '@/lib/api/types';
import { problemCode } from '@/lib/errors';
import { useWs, useWsMutation } from '@/lib/queries';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';
import { Hits } from './hits';
import { NewDecoy } from './new-decoy';

export function DecoysView() {
  const t = useTranslations('decoys');
  const { canEdit } = useWorkspace();
  const query = useWs<Decoy[]>('decoys', '/decoys');
  // The dialog lives here and not next to its buttons: the first decoy takes the empty page away,
  // and the text that has to be copied must stay.
  const [adding, setAdding] = useState(false);
  const add = canEdit ? (
    <Button data-action="new-decoy" onClick={() => setAdding(true)}>
      <PlusIcon aria-hidden />
      {t('add')}
    </Button>
  ) : null;
  return (
    <>
      <PageHeader
        title={t('title')}
        subtitle={t('subtitle')}
        actions={query.data?.length ? add : null}
      />
      <QueryView query={query}>
        {(decoys) =>
          decoys.length ? (
            <Card>
              <ul aria-label={t('list')} className="divide-y">
                {decoys.map((decoy) => (
                  <Row key={decoy.id} decoy={decoy} />
                ))}
              </ul>
            </Card>
          ) : (
            <EmptyState
              icon={MagnetIcon}
              title={t('empty.title')}
              body={t('empty.body')}
              action={add}
            />
          )
        }
      </QueryView>
      <NewDecoy open={adding} onOpenChange={setAdding} />
    </>
  );
}

function Row({ decoy }: { decoy: Decoy }) {
  const t = useTranslations('decoys');
  const format = useFormat();
  const { canEdit } = useWorkspace();
  return (
    <li
      data-decoy={decoy.name}
      className="grid gap-x-8 gap-y-4 px-4 py-5 sm:px-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_12rem]"
    >
      <div className="min-w-0 text-sm">
        <p className="caps text-muted-foreground">{t(`kinds.${decoy.kind}`)}</p>
        <h2 className="mt-0.5 text-base font-bold wrap-anywhere">
          <bdi>{decoy.name}</bdi>
        </h2>
        <p className="mt-2 text-muted-foreground">
          {t('place')}{' '}
          <bdi className="font-medium wrap-anywhere text-foreground">{decoy.place}</bdi>
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {decoy.createdBy
            ? t('placedBy', { name: decoy.createdBy, date: format.date(decoy.createdAt) })
            : format.date(decoy.createdAt)}
        </p>
      </div>
      <div className="min-w-0">
        <p className="mb-1.5 caps text-muted-foreground">{t('text')}</p>
        <Command>{decoy.snippet}</Command>
        {decoy.isPublicDemo ? (
          <p className="mt-2.5 text-sm text-muted-foreground">
            {t('isPublic')}{' '}
            <Link
              href="/leak"
              data-action="play"
              className="font-semibold whitespace-nowrap text-foreground underline decoration-input underline-offset-4 hover:decoration-foreground"
            >
              {t('tryIt')}
            </Link>
          </p>
        ) : null}
      </div>
      <div className="flex min-w-0 items-end justify-between gap-3 lg:flex-col lg:items-stretch">
        <Stat
          label={t('uses')}
          value={
            <span className={cn(decoy.hits > 0 && 'text-alarm')} data-hits={decoy.hits}>
              {format.number(decoy.hits)}
            </span>
          }
          hint={
            decoy.lastHitAt ? (
              <>
                {t('last')} <Ago at={decoy.lastHitAt} />
              </>
            ) : (
              t('never')
            )
          }
        />
        <div className="flex gap-1.5">
          {decoy.hits ? <Hits decoy={decoy} /> : null}
          {canEdit ? <Remove decoy={decoy} /> : null}
        </div>
      </div>
    </li>
  );
}

function Remove({ decoy }: { decoy: Decoy }) {
  const t = useTranslations('decoys.remove');
  const tc = useTranslations('common');
  const remove = useWsMutation(() => api<null>(`/decoys/${decoy.id}`, { method: 'DELETE' }));
  return (
    <ConfirmButton
      size="icon-sm"
      action="remove-decoy"
      aria-label={`${tc('remove')}: ${decoy.name}`}
      title={t('title')}
      body={t('body')}
      confirm={tc('remove')}
      confirmVariant="alarm"
      onConfirm={() =>
        remove.mutateAsync(undefined).catch((error: unknown) => {
          // The general sentence for this code speaks of settings.
          throw problemCode(error) === 'DEMO_ONLY' ? t('stays') : error;
        })
      }
    >
      <Trash2Icon aria-hidden />
    </ConfirmButton>
  );
}
