'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { LockIcon, PencilIcon, ScanTextIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { ErrorState, Problem } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api } from '@/lib/api/client';
import type { Finding, Sample, Scan } from '@/lib/api/types';
import { useText } from '@/lib/text';
import { useFormat } from '@/lib/use-format';
import { Comparison } from './comparison';
import { Findings } from './findings';
import { MarkedText } from './marked-text';

const OWN = 'own';
const NAMED = ['config', 'lookalikes', 'hidden'] as const;
/** The API refuses longer texts. */
const MOST = 65_536;

/** What one tab holds: the text in it, and the one that was scanned last. */
interface Desk {
  text: string;
  scanned: string | null;
  editing: boolean;
  /** Counts the scans, so that the bars slide again when the same text is scanned twice. */
  run: number;
}

/** The finding whose reasons are open at first: the surest leak, or the surest look-alike. */
export function tellingOne(findings: readonly Finding[]): number | null {
  const leaks = findings.some((finding) => finding.verdict === 'leak');
  let best: number | null = null;
  findings.forEach((finding, index) => {
    if (leaks && finding.verdict !== 'leak') return;
    const sure = (at: number) => (leaks ? 1 : -1) * findings[at].probability;
    if (best === null || sure(index) > sure(best)) best = index;
  });
  return best;
}

/** The first thing on the page is the tool itself: a text, and what Kashif says about it. */
export function Scanner() {
  const t = useTranslations('landing.scan');
  const t2 = useText();
  const format = useFormat();
  const field = useRef<HTMLTextAreaElement>(null);
  const samples = useQuery({
    queryKey: ['scan-samples'],
    queryFn: ({ signal }) => api<Sample[]>('/scan/samples', { signal }),
    staleTime: Infinity,
  });
  const [tab, setTab] = useState('');
  const [desks, setDesks] = useState<Record<string, Desk>>({});
  const [opened, setOpened] = useState<{ of: string; index: number | null } | null>(null);

  const current = tab || samples.data?.[0]?.key || OWN;
  const sample = samples.data?.find((item) => item.key === current);
  const desk: Desk = desks[current] ?? {
    text: sample?.text ?? '',
    scanned: sample?.text ?? null,
    editing: current === OWN,
    run: 0,
  };
  const change = (changes: Partial<Desk>) =>
    setDesks((all) => ({ ...all, [current]: { ...desk, ...changes } }));

  const path = sample?.path;
  const scan = useQuery({
    queryKey: ['scan', current, desk.run, desk.scanned],
    queryFn: ({ signal }) =>
      api<Scan>('/scan', { method: 'POST', body: { text: desk.scanned, path }, signal }),
    enabled: desk.scanned !== null && !desk.editing,
    staleTime: Infinity,
    gcTime: 60_000,
    retry: false,
    // The old answer stays while the same text is read again, so nothing collapses and jumps.
    placeholderData: desk.run > 0 ? keepPreviousData : undefined,
  });

  if (samples.isError)
    return <ErrorState error={samples.error} onRetry={() => void samples.refetch()} />;
  if (!samples.data) return <Skeleton className="h-[42rem] border-t-2" />;

  const send = () => {
    if (desk.text.trim()) change({ scanned: desk.text, editing: false, run: desk.run + 1 });
  };
  const edit = () => {
    change({ editing: true });
    requestAnimationFrame(() => field.current?.focus());
  };
  const result = desk.editing || scan.isPlaceholderData ? undefined : scan.data;
  const findings = result?.findings ?? [];
  const id = `${current}|${desk.run}`;
  const open = opened?.of === id ? opened.index : tellingOne(findings);
  const choose = (index: number | null) => setOpened({ of: id, index });
  const nameOf = (item: Sample) => {
    const known = NAMED.find((key) => key === item.key);
    return known ? t(known) : t2(item.title);
  };

  return (
    <Card aria-label={t('label')} data-scanner={result ? 'done' : 'waiting'}>
      <Tabs value={current} onValueChange={setTab}>
        <TabsList aria-label={t('label')} className="px-4 sm:px-5">
          {samples.data.map((item) => (
            <TabsTrigger key={item.key} value={item.key} data-sample={item.key} className="h-12">
              {nameOf(item)}
            </TabsTrigger>
          ))}
          <TabsTrigger value={OWN} data-sample={OWN} className="h-12">
            {t('own')}
          </TabsTrigger>
        </TabsList>
        <TabsContent
          value={current}
          className="grid pt-0 outline-none lg:grid-cols-2"
          tabIndex={-1}
        >
          <div className="flex min-w-0 flex-col">
            <div className="flex min-h-13 items-center justify-between gap-3 border-b ps-4 pe-2.5 sm:ps-5">
              <p className="min-w-0 truncate text-sm text-muted-foreground">
                {path ? <bdi className="font-mono text-xs">{path}</bdi> : t('own')}
              </p>
              <div className="flex shrink-0 items-center gap-1">
                {desk.editing ? null : (
                  <Button variant="ghost" size="sm" onClick={edit} data-action="edit">
                    <PencilIcon aria-hidden />
                    {t('edit')}
                  </Button>
                )}
                <Button
                  size="sm"
                  onClick={send}
                  disabled={!desk.text.trim() || scan.isFetching}
                  data-action="scan"
                >
                  <ScanTextIcon aria-hidden />
                  {t('go')}
                </Button>
              </div>
            </div>
            <div className="flex-1">
              {desk.editing ? (
                <Textarea
                  ref={field}
                  dir="ltr"
                  value={desk.text}
                  maxLength={MOST}
                  onChange={(event) => change({ text: event.target.value })}
                  aria-label={t('text')}
                  placeholder={t('placeholder')}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoComplete="off"
                  className="block h-full min-h-96 resize-y rounded-none border-0 bg-transparent px-4 py-3 font-mono leading-5 -outline-offset-2 sm:px-5 sm:text-xs"
                />
              ) : (
                <div className="max-h-[46rem] scrollbar-thin overflow-y-auto">
                  <MarkedText
                    key={`${id}|${scan.dataUpdatedAt}`}
                    text={desk.scanned ?? ''}
                    findings={findings}
                    chosen={open}
                    onChoose={choose}
                  />
                </div>
              )}
            </div>
            <p className="flex items-center gap-2 border-t px-4 py-2.5 text-xs text-muted-foreground sm:px-5">
              <LockIcon className="size-3.5 shrink-0" aria-hidden />
              {t('promise')}
            </p>
          </div>
          <div className="min-w-0 border-t lg:border-s lg:border-t-0" aria-live="polite">
            {scan.isError && !desk.editing ? (
              <Problem error={scan.error} className="px-4 py-4 sm:px-5" />
            ) : result ? (
              <>
                <Comparison findings={findings} />
                <p className="flex flex-wrap items-baseline justify-between gap-x-4 border-y bg-muted px-4 py-1.5 text-xs sm:px-5">
                  <span className="font-semibold">
                    {findings.length ? t('found', { count: findings.length }) : t('none')}
                  </span>
                  <span className="text-muted-foreground tabular" data-took>
                    {t('read', { lines: result.lines, ms: format.number(result.tookMs, 1) })}
                  </span>
                </p>
                <Findings findings={findings} open={open} onOpen={choose} />
              </>
            ) : desk.editing ? (
              <p className="px-4 py-4 text-sm text-pretty text-muted-foreground sm:px-5">
                {desk.scanned === null ? t('before') : t('changed')}
              </p>
            ) : (
              <div className="space-y-3 p-4 sm:p-5" aria-busy="true">
                <Skeleton className="h-24" />
                <Skeleton className="h-64" />
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </Card>
  );
}
