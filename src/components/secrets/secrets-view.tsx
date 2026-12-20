'use client';

import { SearchIcon, TerminalIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState } from 'react';
import { Ago } from '@/components/ago';
import { CaseNumber } from '@/components/case-number';
import { Pager } from '@/components/cases/pager';
import { useActiveTab } from '@/components/cases/use-active-tab';
import { Redacted } from '@/components/redacted';
import { Stamp } from '@/components/stamp';
import { EmptyState, LoadingBlock, PageHeader, QueryView } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label, Switch } from '@/components/ui/label';
import { Table, Td, Th } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Link } from '@/i18n/navigation';
import type { SecretList, SecretRow } from '@/lib/api/types';
import { useWs } from '@/lib/queries';
import { useText } from '@/lib/text';
import { useUrlState } from '@/lib/url-state';
import { useFormat } from '@/lib/use-format';
import { useWorkspace } from '@/lib/workspace';
import { FilePath } from './file-path';
import { SecretStamp } from './secret-stamp';

const VIEWS = ['open', 'review', 'closed', 'ignored', 'all'] as const;
const PAGE_SIZE = 25;

/** Everything that is chosen here stands in the address, so a list can be sent to somebody. */
function useFilters() {
  const { params, patch } = useUrlState();
  return {
    view: VIEWS.find((name) => name === params.get('view')) ?? VIEWS[0],
    q: params.get('q') ?? '',
    publicOnly: params.get('public') === 'true',
    page: Math.max(1, Math.floor(Number(params.get('page'))) || 1),
    patch,
  } as const;
}

/** What is typed into the search field. It goes into the address a moment after the last letter. */
function useSearch(q: string, patch: ReturnType<typeof useUrlState>['patch']) {
  const [text, setText] = useState(q);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    // Back and Forward change the address, and the field follows.
    const follow = () => setText(new URLSearchParams(window.location.search).get('q') ?? '');
    window.addEventListener('popstate', follow);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener('popstate', follow);
    };
  }, []);
  const type = (next: string) => {
    setText(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => patch({ q: next.trim() || null, page: null }), 300);
  };
  const clear = () => {
    setText('');
    clearTimeout(timer.current);
    patch({ q: null, public: null, page: null });
  };
  return { text, type, clear } as const;
}

export function SecretsView() {
  const t = useTranslations('secrets');
  const format = useFormat();
  const { workspace } = useWorkspace();
  const { view, q, publicOnly, page, patch } = useFilters();
  const search = useSearch(q, patch);
  const tabs = useActiveTab();
  const query = useWs<SecretList>('secrets', '/secrets', {
    query: {
      view,
      q: q || undefined,
      public: publicOnly || undefined,
      page,
      pageSize: PAGE_SIZE,
    },
  });
  const { data, isPlaceholderData } = query;
  const filtered = Boolean(q) || publicOnly;
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : page;

  // A list gets shorter when somebody works on it, and then its last page is gone.
  useEffect(() => {
    if (!isPlaceholderData && page > pages) patch({ page: pages > 1 ? String(pages) : null });
  }, [isPlaceholderData, page, pages, patch]);

  if (data && !filtered && !data.counts.all && !workspace.isSimulated) {
    return (
      <>
        <PageHeader title={t('title')} subtitle={t('subtitle')} />
        <EmptyState
          icon={TerminalIcon}
          title={t('empty.start')}
          body={t('empty.startBody')}
          action={
            <Button asChild>
              <Link href="/settings">{t('empty.startAction')}</Link>
            </Button>
          }
        />
      </>
    );
  }
  return (
    <>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      <Tabs
        value={view}
        onValueChange={(next) =>
          patch({ view: next === VIEWS[0] ? null : next, page: null }, 'push')
        }
      >
        <TabsList ref={tabs} aria-label={t('views.label')}>
          {VIEWS.map((name) => (
            <TabsTrigger key={name} value={name} data-tab={name}>
              {t(`views.${name}`)}
              {data ? (
                <span className="font-mono text-xs font-normal text-muted-foreground tabular">
                  {format.number(data.counts[name])}
                </span>
              ) : null}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={view} className="pt-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <p className="min-w-0 flex-1 basis-72 text-sm text-pretty text-muted-foreground">
              {t(`about.${view}`)}
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 max-sm:w-full">
              <SearchField value={search.text} onChange={search.type} />
              <PublicOnly
                on={publicOnly}
                onChange={(on) => patch({ public: on ? 'true' : null, page: null })}
              />
            </div>
          </div>
          <QueryView query={query} loading={<LoadingBlock rows={8} />}>
            {(list) =>
              list.items.length ? (
                <Card>
                  <SecretTable items={list.items} label={t(`views.${view}`)} />
                  <Pager
                    page={page}
                    pageSize={PAGE_SIZE}
                    total={list.total}
                    onPage={(next) => {
                      patch({ page: next > 1 ? String(next) : null }, 'push');
                      window.scrollTo({ top: 0 });
                    }}
                  />
                </Card>
              ) : filtered ? (
                <EmptyState
                  icon={SearchIcon}
                  title={t('empty.search')}
                  body={t('empty.searchBody')}
                  action={
                    <Button variant="outline" data-action="clear-search" onClick={search.clear}>
                      {t('empty.clear')}
                    </Button>
                  }
                />
              ) : (
                <EmptyState title={t(`empty.${view}`)} body={t(`empty.${view}Body`)} />
              )
            }
          </QueryView>
        </TabsContent>
      </Tabs>
    </>
  );
}

function SearchField({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  const t = useTranslations('secrets');
  return (
    <div className="relative max-sm:w-full">
      <SearchIcon
        className="pointer-events-none absolute inset-y-0 start-2.5 my-auto size-4 text-muted-foreground"
        aria-hidden
      />
      <Input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={t('search')}
        aria-label={t('search')}
        maxLength={100}
        className="ps-8 sm:w-76"
        data-filter="search"
      />
    </div>
  );
}

function PublicOnly({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const t = useTranslations('secrets');
  const id = useId();
  return (
    <div className="flex items-center gap-2.5">
      <Switch id={id} checked={on} onCheckedChange={onChange} data-filter="public" />
      <Label htmlFor={id}>{t('publicOnly')}</Label>
    </div>
  );
}

/** On a narrow screen the place moves under the secret, and the rest stays on the next page. */
function SecretTable({ items, label }: { items: readonly SecretRow[]; label: string }) {
  const t = useTranslations('secrets');
  return (
    <Table label={label} wrapClassName="relative">
      <thead>
        <tr>
          <Th className="ps-4 sm:ps-5">{t('columns.secret')}</Th>
          <Th className="max-md:hidden">{t('columns.place')}</Th>
          <Th className="max-lg:hidden">{t('columns.author')}</Th>
          <Th className="max-md:hidden">{t('columns.found')}</Th>
          <Th end className="max-md:hidden">
            {t('columns.probability')}
          </Th>
          <Th className="max-xl:hidden">{t('columns.key')}</Th>
          <Th className="max-md:hidden">{t('columns.case')}</Th>
          <Th className="pe-4 sm:pe-5">{t('columns.status')}</Th>
        </tr>
      </thead>
      <tbody>
        {items.map((secret) => (
          <Row key={secret.id} secret={secret} />
        ))}
      </tbody>
    </Table>
  );
}

function Row({ secret }: { secret: SecretRow }) {
  const t2 = useText();
  const format = useFormat();
  return (
    <tr data-secret={secret.id} className="align-top">
      <Th scope="row" className="ps-4 whitespace-normal sm:ps-5">
        <Link href={`/secrets/${secret.id}`} className="group inline-block">
          <span className="block underline decoration-transparent underline-offset-4 group-hover:decoration-foreground">
            {t2(secret.name)}
          </span>
          <Redacted mask={secret.mask} className="mt-0.5 text-sm font-normal" />
        </Link>
        <span className="mt-1.5 block space-y-1 text-xs font-normal md:hidden">
          <Place secret={secret} />
          <span className="flex flex-wrap gap-x-3 text-muted-foreground">
            <bdi>{secret.author}</bdi>
            <Ago at={secret.foundAt} />
          </span>
        </span>
      </Th>
      <Td className="text-xs/5 max-md:hidden">
        <Place secret={secret} />
      </Td>
      <Td className="max-lg:hidden">
        <bdi>{secret.author}</bdi>
      </Td>
      <Td className="whitespace-nowrap max-md:hidden">
        <Ago at={secret.foundAt} />
      </Td>
      <Td end className="text-xs/5 max-md:hidden">
        {format.probability(secret.probability)}
      </Td>
      <Td className="max-xl:hidden">
        {secret.credential ? <bdi>{secret.credential.name}</bdi> : <None />}
      </Td>
      <Td className="max-md:hidden">
        {secret.case ? (
          <Link
            href={`/cases/${secret.case.id}`}
            className="underline decoration-input underline-offset-4 hover:decoration-foreground"
          >
            <CaseNumber value={secret.case.number} />
          </Link>
        ) : (
          <None />
        )}
      </Td>
      <Td className="pe-4 sm:pe-5">
        <span className="flex flex-col items-start gap-1.5">
          <SecretStamp secret={secret} />
          <span className="font-mono text-xs tabular md:hidden">
            {format.probability(secret.probability)}
          </span>
        </span>
      </Td>
    </tr>
  );
}

function Place({ secret }: { secret: SecretRow }) {
  const t = useTranslations('secrets');
  return (
    <>
      <span className="flex flex-wrap items-center gap-2 font-semibold">
        <bdi className="font-mono wrap-anywhere" dir="ltr">
          {secret.repository}
        </bdi>
        {secret.isPublic ? <Stamp>{t('public')}</Stamp> : null}
      </span>
      <span className="block text-muted-foreground">
        <bdi className="font-mono wrap-anywhere" dir="ltr">
          <FilePath path={secret.path} />
        </bdi>
      </span>
    </>
  );
}

const None = () => (
  <span className="text-muted-foreground" aria-hidden>
    –
  </span>
);
