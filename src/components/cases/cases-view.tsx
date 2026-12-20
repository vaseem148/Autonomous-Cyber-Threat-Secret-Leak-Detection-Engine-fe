'use client';

import { FolderOpenIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { Ago } from '@/components/ago';
import { CaseNumber } from '@/components/case-number';
import { Severity } from '@/components/severity';
import { EmptyState, LoadingBlock, PageHeader, QueryView } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Table, Td, Th } from '@/components/ui/table';
import { Segmented, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Link } from '@/i18n/navigation';
import type { CaseKind, CaseList, CaseRow } from '@/lib/api/types';
import { useText } from '@/lib/text';
import { useUrlState } from '@/lib/url-state';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';
import { KindStamps, StatusStamp, useWho } from './case-signs';
import { Pager } from './pager';
import { useActiveTab } from './use-active-tab';
import { choiceIn, KINDS, type Tab, TABS, useCases } from './use-cases';

/** Every case of the company. Status, kind and page stand in the address. */
export function CasesView() {
  const t = useTranslations('cases');
  const tc = useTranslations('common');
  const format = useFormat();
  const { params, patch } = useUrlState();
  const asked = choiceIn(params);
  const { kind, page } = asked;
  const tabs = useActiveTab();
  const query = useCases({ ...asked, status: asked.status ?? 'waiting' });
  const { data, isPlaceholderData } = query;

  // Without a choice in the address: what waits for an answer comes first, if anything does.
  const first = data && !isPlaceholderData ? (data.counts.waiting ? 'waiting' : 'all') : null;
  useEffect(() => {
    if (!asked.status && first) patch({ status: first });
  }, [asked.status, first, patch]);
  // Cases move from one list to another while somebody looks, so the last page can vanish.
  const gone = Boolean(data && !isPlaceholderData && data.total && !data.items.length && page > 1);
  useEffect(() => {
    if (gone) patch({ page: null });
  }, [gone, patch]);

  const status = asked.status;
  const counts = data?.counts;
  const countOf = (tab: Tab) =>
    counts &&
    (tab === 'all' ? counts.waiting + counts.working + counts.open + counts.closed : counts[tab]);
  const choose = (changes: Record<string, string | null>) =>
    patch({ page: null, ...changes }, 'push');

  return (
    <>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      <Tabs value={status ?? ''} onValueChange={(tab) => choose({ status: tab })}>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 lg:border-b">
          <TabsList
            ref={tabs}
            aria-label={t('statusLabel')}
            className="max-w-full max-lg:w-full lg:-mb-px lg:border-b-0"
          >
            {TABS.filter((tab) => tab !== 'open' || status === 'open' || counts?.open).map(
              (tab) => (
                <TabsTrigger key={tab} value={tab} data-tab={tab}>
                  {tab === 'all' ? tc('all') : t(`status.${tab}`)}
                  <span
                    className={cn(
                      'font-mono text-xs font-medium tabular',
                      tab === 'waiting' && countOf(tab)
                        ? 'bg-bar px-1 font-bold text-background'
                        : 'text-muted-foreground',
                    )}
                  >
                    {counts ? format.number(countOf(tab)) : ''}
                  </span>
                </TabsTrigger>
              ),
            )}
          </TabsList>
          <Segmented<CaseKind | 'all'>
            label={t('kindLabel')}
            value={kind ?? 'all'}
            onChange={(next) => choose({ kind: next === 'all' ? null : next })}
            options={[
              { value: 'all', label: tc('all') },
              ...KINDS.map((value) => ({ value, label: t(`kinds.${value}`) })),
            ]}
            className="lg:mb-2"
          />
        </div>
        {status ? (
          <TabsContent value={status} className="pt-5" tabIndex={-1}>
            <QueryView query={query} loading={<LoadingBlock rows={8} />}>
              {(list) =>
                list.items.length ? (
                  <Card>
                    <CaseTable items={list.items} />
                    <Pager
                      page={page}
                      pageSize={list.pageSize}
                      total={list.total}
                      onPage={(next) => patch({ page: next > 1 ? String(next) : null }, 'push')}
                    />
                  </Card>
                ) : (
                  <Nothing
                    tab={status}
                    kind={kind}
                    counts={list.counts}
                    onShowAll={() => choose({ status: 'all', kind: null })}
                  />
                )
              }
            </QueryView>
          </TabsContent>
        ) : (
          <div className="pt-5">
            <QueryView query={query} loading={<LoadingBlock rows={8} />}>
              {() => <LoadingBlock rows={8} />}
            </QueryView>
          </div>
        )}
      </Tabs>
    </>
  );
}

/** On a narrow screen every case is one cell, and the whole row leads to it on every screen. */
function CaseTable({ items }: { items: readonly CaseRow[] }) {
  const t = useTranslations('cases');
  const t2 = useText();
  const format = useFormat();
  const who = useWho();
  const wide = 'hidden lg:table-cell';
  return (
    <Table label={t('title')}>
      <thead className="max-lg:sr-only">
        <tr>
          <Th className="lg:ps-5">{t('number')}</Th>
          <Th className={wide}>{t('severity')}</Th>
          <Th className={wide}>{t('statusHead')}</Th>
          <Th className={wide}>{t('opened')}</Th>
          <Th end className={wide}>
            {t('worth')}
          </Th>
          <Th className="hidden pe-5 xl:table-cell">{t('decider')}</Th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr
            key={item.id}
            data-case={item.number}
            className="relative transition-colors hover:bg-secondary/60"
          >
            <Th scope="row" className="py-3 text-start whitespace-normal sm:px-5">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <CaseNumber value={item.number} className="me-1 text-xs font-medium" />
                <KindStamps item={item} />
                <StatusStamp status={item.status} className="lg:hidden" />
              </span>
              <Link
                href={`/cases/${item.id}`}
                className="mt-1 block font-semibold text-pretty after:absolute after:inset-0"
              >
                {t2(item.title)}
              </Link>
              <span className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-normal text-muted-foreground lg:hidden">
                <Severity level={item.severity} className="text-xs text-foreground" />
                <Ago at={item.openedAt} />
                {item.valueAtRisk === null ? null : (
                  <span className="tabular">{format.moneyShort(item.valueAtRisk)}</span>
                )}
              </span>
            </Th>
            <Td className={wide}>
              <Severity level={item.severity} />
            </Td>
            <Td className={wide}>
              <StatusStamp status={item.status} />
            </Td>
            <Td className={cn(wide, 'whitespace-nowrap')}>
              <Ago at={item.openedAt} />
            </Td>
            <Td end className={wide}>
              {format.moneyShort(item.valueAtRisk)}
            </Td>
            <Td className="hidden pe-5 xl:table-cell">
              {item.decidedBy ? who(item.decidedBy) : '–'}
            </Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

/** An empty list says why it is empty: all is decided, nothing matches, or nothing is connected. */
function Nothing({
  tab,
  kind,
  counts,
  onShowAll,
}: {
  tab: Tab;
  kind: CaseKind | null;
  counts: CaseList['counts'];
  onShowAll: () => void;
}) {
  const t = useTranslations('cases');
  const { workspace, isOwner } = useWorkspace();
  const some = Object.values(counts).some((count) => count > 0);
  if (!some && !kind && !workspace.isSimulated) {
    return (
      <EmptyState
        icon={FolderOpenIcon}
        title={t('noneYet')}
        body={t('noneYetBody')}
        action={
          isOwner ? (
            <Button asChild>
              <Link href="/settings?tab=keys">{t('connect')}</Link>
            </Button>
          ) : null
        }
      />
    );
  }
  const answered = tab === 'waiting' && !kind;
  return (
    <EmptyState
      icon={FolderOpenIcon}
      title={t(answered ? 'noWaiting' : 'noMatch')}
      body={t(answered ? 'noWaitingBody' : 'noMatchBody')}
      action={
        <Button variant="outline" size="sm" onClick={onShowAll}>
          {t('showAll')}
        </Button>
      }
    />
  );
}
