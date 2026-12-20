'use client';

import { ArrowRightIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Ago } from '@/components/ago';
import { type FactItem, Facts } from '@/components/facts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Link } from '@/i18n/navigation';
import type { Case } from '@/lib/api/types';
import { useText } from '@/lib/text';
import { useFormat } from '@/lib/use-format';
import { after } from './after';

/** Where the secret was found, and which key of the company it is. */
export function FindingCard({ item }: { item: Case }) {
  const t = useTranslations('cases');
  const t2 = useText();
  const format = useFormat();
  const { secret, credential } = item;
  if (item.kind === 'decoy') return <DecoyCard item={item} />;
  if (!secret && !credential) return null;
  const facts: (FactItem | false)[] = [
    secret !== null && { label: t('keyKind'), value: t2(secret.name) },
    secret !== null && {
      label: t('file'),
      value: <span className="font-mono text-xs">{secret.path}</span>,
    },
    secret !== null && { label: t('repository'), value: secret.repository },
    secret !== null && {
      label: t('readers'),
      value: t(secret.isPublic ? 'anybody' : 'company'),
      tone: secret.isPublic ? 'bad' : 'plain',
    },
    secret !== null && { label: t('author'), value: secret.author },
    secret !== null && {
      label: t('found'),
      value: t('foundAfter', {
        duration: after(format.duration(Date.parse(secret.foundAt) - Date.parse(secret.leakedAt))),
      }),
    },
    secret !== null && { label: t('real'), value: format.probability(secret.probability) },
    { label: t('inVault'), value: credential?.name ?? t('notKnown') },
    credential !== null && { label: t('team'), value: credential.team },
  ];
  return (
    <Card>
      <CardHeader title={t(secret ? 'finding' : 'key')} />
      <CardContent>
        <Facts items={facts.filter((fact) => fact !== false)} />
        {secret ? (
          <Button variant="link" size="sm" asChild className="mt-2">
            <Link href={`/secrets/${secret.id}`}>
              {t('openSecret')}
              <ArrowRightIcon className="rtl:rotate-180" aria-hidden />
            </Link>
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

/** A decoy is no finding. What counts is how often somebody tried it, and from where. */
function DecoyCard({ item }: { item: Case }) {
  const t = useTranslations('cases');
  const format = useFormat();
  const hits = item.events.filter((event) => event.kind === 'decoy');
  const networks = [...new Set(hits.map((hit) => String(hit.data.network)))];
  return (
    <Card>
      <CardHeader title={t('trap')} />
      <CardContent>
        <Facts
          items={[
            { label: t('used'), value: t('times', { count: hits.length }) },
            { label: t('lastUsed'), value: <Ago at={hits.at(-1)?.at ?? item.openedAt} /> },
            { label: t('from'), value: format.list(networks) },
          ]}
        />
        <Button variant="link" size="sm" asChild className="mt-2">
          <Link href="/decoys">
            {t('openDecoys')}
            <ArrowRightIcon className="rtl:rotate-180" aria-hidden />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
