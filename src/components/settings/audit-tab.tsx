'use client';

import { LinkIcon, ScrollTextIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMutation } from '@tanstack/react-query';
import { Stamp } from '@/components/stamp';
import { EmptyState, Problem, QueryView } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Table, Td, Th } from '@/components/ui/table';
import { api } from '@/lib/api/client';
import type { AuditCheck, AuditPage } from '@/lib/api/types';
import { useWs } from '@/lib/queries';
import { useText } from '@/lib/text';
import { useUrlState } from '@/lib/url-state';
import { useFormat } from '@/lib/use-format';
import { useWorkspace } from '@/lib/workspace';

const PAGE_SIZE = 25;
/** How the API signs what Kashif did by itself. */
const KASHIF = 'kashif';

/** What was done, by whom, and whether somebody changed the record afterwards. */
export function AuditTab() {
  const t = useTranslations('settings.audit');
  const { workspaceId } = useWorkspace();
  const { params, patch } = useUrlState();
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '', 10) || 1);
  const audit = useWs<AuditPage>('audit', '/audit', { query: { page, pageSize: PAGE_SIZE } });
  const check = useMutation({
    mutationFn: () => api<AuditCheck>(`/workspaces/${workspaceId}/audit/check`),
  });
  return (
    <Card>
      <CardHeader
        title={t('title')}
        note={t('note')}
        actions={
          <Button
            size="sm"
            variant="outline"
            disabled={check.isPending}
            onClick={() => check.mutate()}
            data-action="check-chain"
          >
            <LinkIcon aria-hidden />
            {t('check')}
          </Button>
        }
      />
      <CardContent>
        <Problem error={check.error} className="mb-4" />
        {check.data ? <Result check={check.data} /> : null}
        <QueryView query={audit}>
          {(data) =>
            data.total ? (
              <Entries data={data} onPage={(next) => patch({ page: String(next) }, 'push')} />
            ) : (
              <EmptyState icon={ScrollTextIcon} title={t('empty')} body={t('emptyBody')} />
            )
          }
        </QueryView>
      </CardContent>
    </Card>
  );
}

function Result({ check }: { check: AuditCheck }) {
  const t = useTranslations('settings.audit');
  const format = useFormat();
  return (
    <div
      role="status"
      data-chain={check.ok ? 'whole' : 'broken'}
      className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-foreground px-4 py-3 text-sm"
    >
      <Stamp tone={check.ok ? 'safe' : 'alarm'}>{check.ok ? t('whole') : t('broken')}</Stamp>
      <p className="min-w-0 flex-1 basis-72">
        {check.ok
          ? t('wholeBody', { count: check.entries, number: format.number(check.entries) })
          : t('brokenBody', { number: format.number(check.brokenAt) })}
        <span className="mt-0.5 block text-xs text-muted-foreground">
          {t('head')}{' '}
          <bdi dir="ltr" className="font-mono break-all">
            {check.head}
          </bdi>
        </span>
      </p>
    </div>
  );
}

function Entries({ data, onPage }: { data: AuditPage; onPage: (page: number) => void }) {
  const t = useTranslations('settings.audit');
  const tc = useTranslations('common');
  const text = useText();
  const format = useFormat();
  const first = (data.page - 1) * data.pageSize + 1;
  const last = Math.min(data.page * data.pageSize, data.total);
  return (
    <>
      <Table label={t('title')} className="min-w-3xl">
        <thead>
          <tr>
            <Th end>{t('number')}</Th>
            <Th>{t('when')}</Th>
            <Th>{t('who')}</Th>
            <Th>{t('what')}</Th>
            <Th>{t('about')}</Th>
            <Th end>{t('hash')}</Th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((entry) => (
            <tr key={entry.seq}>
              <Td end>{entry.seq}</Td>
              <Td className="whitespace-nowrap">{format.dateTime(entry.at)}</Td>
              <Td className="whitespace-nowrap">
                <bdi>{entry.by === KASHIF ? tc('product') : entry.by}</bdi>
              </Td>
              <Td className="whitespace-nowrap">{text(entry.action)}</Td>
              <Td className="wrap-anywhere">
                <bdi>{entry.subject}</bdi>
              </Td>
              <Td end>
                <span dir="ltr" title={entry.hash}>
                  {entry.hash.slice(0, 8)}
                </span>
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
      {data.total > data.pageSize ? (
        <nav
          aria-label={t('pages')}
          className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4"
        >
          <p className="text-sm text-muted-foreground tabular">
            {t('range', {
              first: format.number(Math.min(first, last)),
              last: format.number(last),
              total: format.number(data.total),
            })}
          </p>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={data.page <= 1}
              onClick={() => onPage(data.page - 1)}
            >
              {tc('previous')}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={last >= data.total}
              onClick={() => onPage(data.page + 1)}
              data-action="next-page"
            >
              {tc('next')}
            </Button>
          </div>
        </nav>
      ) : null}
    </>
  );
}
