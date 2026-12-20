'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowRightIcon, PenLineIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Locked, Problem } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { api } from '@/lib/api/client';
import type { Case, CaseSummary } from '@/lib/api/types';
import { useHealth, wsKey } from '@/lib/queries';
import { useText } from '@/lib/text';
import { useFormat } from '@/lib/use-format';
import { useWorkspace } from '@/lib/workspace';

/** The case in a few sentences, what to look at next, and who wrote that. */
export function SummaryCard({ item }: { item: Case }) {
  const t = useTranslations('cases');
  const t2 = useText();
  const format = useFormat();
  const { summary } = item;
  return (
    <Card data-summary={summary.source}>
      <CardHeader title={t('short')} />
      <CardContent className="space-y-4">
        <p className="max-w-3xl leading-relaxed text-pretty">{t2(summary.text)}</p>
        {summary.next.length ? (
          <div>
            <h3 className="caps text-muted-foreground">{t('next')}</h3>
            <ul className="mt-1.5 max-w-3xl space-y-1.5 text-sm">
              {summary.next.map((step, index) => (
                <li key={index} className="flex items-start gap-2">
                  <ArrowRightIcon
                    className="mt-[0.25em] size-3.5 shrink-0 rtl:rotate-180"
                    aria-hidden
                  />
                  <span className="text-pretty">{t2(step)}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-3">
          <p className="text-xs text-muted-foreground">
            {format.list([t(`source.${summary.source}`), format.dateTime(summary.at)])}
          </p>
          <Rewrite item={item} />
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Asks Claude to read the case. As long as nothing new has happened, what Claude wrote once is
 * still right, so the button is only there while the text is the one of the rules.
 */
function Rewrite({ item }: { item: Case }) {
  const t = useTranslations('cases');
  const { workspaceId, canEdit } = useWorkspace();
  const queryClient = useQueryClient();
  const health = useHealth();
  const write = useMutation({
    mutationFn: () => api<CaseSummary>(`/cases/${item.id}/summary`, { method: 'POST' }),
    onSuccess: (summary) =>
      queryClient.setQueryData<Case>(wsKey(workspaceId, 'case', item.id), (before) =>
        before ? { ...before, summary } : before,
      ),
  });
  if (!canEdit || item.summary.source === 'claude') return null;
  if (health.data && !health.data.ai.enabled) {
    return <Locked className="text-xs sm:ms-auto">{t('claudeOff')}</Locked>;
  }
  // The rules answered although Claude was asked, and nothing has happened since.
  const silent = write.data?.source === 'rules' && write.data.at === item.summary.at;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 sm:ms-auto">
      <Problem error={write.error} className="text-xs" />
      {silent ? (
        <p role="status" className="text-xs text-muted-foreground">
          {t('noAnswer')}
        </p>
      ) : null}
      <Button
        variant="outline"
        size="sm"
        data-action="rewrite"
        disabled={write.isPending}
        onClick={() => write.mutate()}
      >
        <PenLineIcon aria-hidden />
        {t(write.isPending ? 'rewriting' : 'rewrite')}
      </Button>
    </div>
  );
}
