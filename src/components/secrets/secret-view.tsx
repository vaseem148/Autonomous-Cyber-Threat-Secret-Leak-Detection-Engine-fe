'use client';

import { ArrowLeftIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { CaseNumber } from '@/components/case-number';
import { after } from '@/components/cases/after';
import { ConfirmButton } from '@/components/confirm';
import { EvidenceChart } from '@/components/credential/evidence-chart';
import { useFactItems } from '@/components/credential/fact-items';
import { OpensGraph } from '@/components/credential/opens-graph';
import { UsageChart } from '@/components/credential/usage-chart';
import { Users } from '@/components/credential/users';
import { type FactItem, Facts } from '@/components/facts';
import { Mark } from '@/components/mark';
import { Reasons } from '@/components/reasons';
import { Redacted } from '@/components/redacted';
import { Stamp } from '@/components/stamp';
import { LoadingBlock, QueryView } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Link } from '@/i18n/navigation';
import { api } from '@/lib/api/client';
import type { Credential, Secret } from '@/lib/api/types';
import { useOne, useWsMutation } from '@/lib/queries';
import { useText } from '@/lib/text';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';
import { excerptLines } from './excerpt-lines';
import { FilePath } from './file-path';
import { SecretStamp, stateOf } from './secret-stamp';

export function SecretView({ id }: { id: string }) {
  const t = useTranslations('secrets');
  const query = useOne<Secret>('secret', '/secrets', id);
  return (
    <>
      <Button asChild variant="link" size="sm" className="mb-2">
        <Link href="/secrets">
          <ArrowLeftIcon className="rtl:-scale-x-100" aria-hidden />
          {t('title')}
        </Link>
      </Button>
      <QueryView query={query} loading={<LoadingBlock rows={10} />}>
        {(secret) => <Detail secret={secret} />}
      </QueryView>
    </>
  );
}

const isAlive = (secret: Secret) => secret.status === 'open' || secret.status === 'rotating';

function Detail({ secret }: { secret: Secret }) {
  const t = useTranslations('secrets');
  return (
    <>
      <Head secret={secret} />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-5">
          <Why secret={secret} />
          <Where secret={secret} />
        </div>
        <div className="min-w-0 space-y-5">
          <OnFile secret={secret} />
          <Tools secret={secret} />
        </div>
      </div>
      {secret.credentialDetail ? (
        <KeyBehind credential={secret.credentialDetail} alive={isAlive(secret)} />
      ) : stateOf(secret) === 'open' ? (
        <section className="mt-5 rounded-md border border-dashed border-input px-4 py-5 sm:px-5">
          <h2 className="text-base font-bold">{t('unknownKey')}</h2>
          <p className="mt-1 max-w-3xl text-sm text-pretty text-muted-foreground">
            {t('unknownKeyBody')}
          </p>
        </section>
      ) : null}
    </>
  );
}

function Head({ secret }: { secret: Secret }) {
  const t = useTranslations('secrets');
  const tc = useTranslations('credential');
  const t2 = useText();
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1>
          <span className="block text-xl display">{t2(secret.name)}</span>
          <Redacted mask={secret.mask} className="mt-2.5 text-3xl font-bold sm:text-5xl" />
        </h1>
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
          <SecretStamp secret={secret} />
          <Stamp tone={secret.isPublic ? (isAlive(secret) ? 'alarm' : 'ink') : 'quiet'}>
            {t(secret.isPublic ? 'public' : 'private')}
          </Stamp>
          <span className="flex flex-wrap gap-x-2 text-muted-foreground">
            <bdi>{secret.provider}</bdi>
            <bdi className="font-mono" dir="ltr">
              {secret.rule}
            </bdi>
          </span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Verdicts secret={secret} />
        {secret.case ? (
          <Button asChild>
            <Link href={`/cases/${secret.case.id}`}>{tc('toCase')}</Link>
          </Button>
        ) : null}
      </div>
    </header>
  );
}

/** A person who has looked at it decides, in the direction that would change something. */
function Verdicts({ secret }: { secret: Secret }) {
  const t = useTranslations('secrets');
  const { canEdit } = useWorkspace();
  const say = useWsMutation((verdict: 'real' | 'false_alarm') =>
    api<Secret>(`/secrets/${secret.id}/verdict`, { method: 'POST', body: { verdict } }),
  );
  const state = stateOf(secret);
  if (!canEdit || state === 'revoked') return null;
  return (
    <>
      {state === 'open' || state === 'rotating' || state === 'review' ? (
        <ConfirmButton
          action="false-alarm"
          title={t('falseTitle')}
          body={t('falseBody')}
          confirm={t('falseAlarm')}
          onConfirm={() => say.mutateAsync('false_alarm')}
        >
          {t('falseAlarm')}
        </ConfirmButton>
      ) : null}
      {state === 'review' || state === 'false_alarm' || state === 'ignored' ? (
        <ConfirmButton
          action="real"
          variant="alarm"
          confirmVariant="alarm"
          title={t('realTitle')}
          body={t('realBody')}
          confirm={t('real')}
          onConfirm={() => say.mutateAsync('real')}
        >
          {t('real')}
        </ConfirmButton>
      ) : null}
    </>
  );
}

function Why({ secret }: { secret: Secret }) {
  const t = useTranslations('secrets');
  const t2 = useText();
  const format = useFormat();
  const toItems = useFactItems();
  // Not by the verdict: a person may have overruled it, and this is about what Kashif thought.
  const title = t(secret.probability >= 0.5 ? 'why' : 'doubt');
  return (
    <Card>
      <CardHeader
        title={title}
        note={t.rich('whyNote', {
          probability: format.probability(secret.probability),
          mark: (inside) => <Mark>{inside}</Mark>,
        })}
      />
      <CardContent className="space-y-5">
        {secret.reasons.length ? (
          <Reasons items={secret.reasons} label={title} />
        ) : (
          <p className="text-sm text-muted-foreground">{t('noReasons')}</p>
        )}
        {secret.facts.length ? (
          <div>
            <h3 className="mb-1.5 caps text-muted-foreground">{t('facts')}</h3>
            <Facts items={toItems(secret.facts)} />
          </div>
        ) : null}
        {secret.layers.length ? (
          <div>
            <h3 className="mb-1.5 caps text-muted-foreground">{t('layers')}</h3>
            <p className="flex flex-wrap gap-1.5">
              {secret.layers.map((layer) => (
                <Stamp key={layer.en}>{t2(layer)}</Stamp>
              ))}
            </p>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function Where({ secret }: { secret: Secret }) {
  const t = useTranslations('secrets');
  const format = useFormat();
  const alive = isAlive(secret);
  return (
    <Card>
      <CardHeader title={t('where')} note={alive ? t('whereNote') : undefined} />
      <CardContent>
        <ul className="space-y-6">
          {secret.occurrences.map((place) => (
            <li key={`${place.repository}/${place.path}:${place.line}@${place.sha}`}>
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1.5">
                <p className="min-w-0 text-sm wrap-anywhere">
                  <bdi className="font-mono" dir="ltr">
                    <b>{place.repository}</b>
                    <FilePath path={`/${place.path}`} />
                  </bdi>
                </p>
                <Stamp tone={place.stillThere ? (alive ? 'alarm' : 'ink') : 'quiet'}>
                  {t(place.stillThere ? 'stillThere' : 'removed')}
                </Stamp>
              </div>
              <p className="mt-1 mb-2.5 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-muted-foreground">
                <span>
                  {t('by', { author: place.author })}{' '}
                  <bdi className="font-mono" dir="ltr" title={place.sha}>
                    {place.sha.slice(0, 8)}
                  </bdi>
                </span>
                <time dateTime={place.at}>{format.dateTime(place.at)}</time>
              </p>
              {place.excerpt === null ? (
                <p className="border-t pt-2.5 text-sm text-muted-foreground">{t('noExcerpt')}</p>
              ) : (
                <Excerpt excerpt={place.excerpt} line={place.line} />
              )}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

/** A few lines of the file. Every covered value is a bar, the line with the secret has ink. */
function Excerpt({ excerpt, line }: { excerpt: string; line: number }) {
  const t = useTranslations('secrets');
  return (
    <div
      dir="ltr"
      tabIndex={0}
      role="region"
      aria-label={t('excerpt')}
      data-excerpt={line}
      className="relative scrollbar-thin overflow-x-auto border bg-background py-2 font-mono text-xs/5 -outline-offset-2"
    >
      <ol className="w-max min-w-full">
        {excerptLines(excerpt, line).map(({ number, parts, found }) => (
          <li key={number} className={cn('flex gap-4 pe-4', found && 'bg-secondary')}>
            <span
              className={cn(
                'w-11 shrink-0 text-end tabular select-none',
                found ? 'font-bold' : 'text-muted-foreground',
              )}
            >
              {number}
            </span>
            <code className="whitespace-pre">
              {parts.map((part, index) =>
                index % 2 ? <Redacted key={index} mask={part} /> : part,
              )}
            </code>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The dry part: when, how fast, which key, which case. */
function OnFile({ secret }: { secret: Secret }) {
  const t = useTranslations('secrets');
  const format = useFormat();
  const { leakedAt, foundAt, closedAt } = secret;
  const items: FactItem[] = [
    { label: t('onFile.leaked'), value: format.dateTime(leakedAt) },
    {
      label: t('onFile.found'),
      value: t('onFile.after', {
        time: after(format.duration(Date.parse(foundAt) - Date.parse(leakedAt))),
      }),
    },
    ...(closedAt ? [{ label: t('onFile.closed'), value: format.dateTime(closedAt) }] : []),
    { label: t('onFile.key'), value: secret.credential?.name ?? t('onFile.noKey') },
    {
      label: t('onFile.case'),
      value: secret.case ? (
        <Link
          href={`/cases/${secret.case.id}`}
          className="underline decoration-input underline-offset-4 hover:decoration-foreground"
        >
          <CaseNumber value={secret.case.number} />
        </Link>
      ) : (
        t('onFile.noCase')
      ),
    },
  ];
  return (
    <Card>
      <CardHeader title={t('onFile.title')} />
      <CardContent>
        <Facts items={items} />
      </CardContent>
    </Card>
  );
}

/** Most companies use a scanner that only knows patterns. This is what it makes of the same line. */
function Tools({ secret }: { secret: Secret }) {
  const t = useTranslations('secrets');
  const tc = useTranslations('common');
  const format = useFormat();
  const says = (hit: boolean) => t(hit ? 'alarm' : 'silent');
  return (
    <Card data-tools>
      <CardHeader title={t('tools')} note={t('toolsNote')} />
      <CardContent>
        <Facts
          items={[
            { label: t('patterns'), value: says(secret.regexHit) },
            { label: t('entropy'), value: says(secret.entropyHit) },
            {
              label: tc('product'),
              value: t('kashif', { probability: format.probability(secret.probability) }),
            },
          ]}
        />
      </CardContent>
    </Card>
  );
}

/** What the vault adds: what can be done with the key, and by whom it is done. */
function KeyBehind({ credential, alive }: { credential: Credential; alive: boolean }) {
  const t = useTranslations('secrets');
  const { canEdit } = useWorkspace();
  return (
    <section className="mt-9">
      <h2 className="text-xl display">{t('key', { name: credential.name })}</h2>
      <p className="mt-1.5 mb-4 max-w-3xl text-sm text-pretty text-muted-foreground">
        {t(alive ? 'keyAlive' : 'keyDead')}
      </p>
      <div className="space-y-5">
        <OpensGraph opens={credential.opens} />
        <Users actors={credential.actors} canEdit={canEdit} />
        <div className="grid gap-5 xl:grid-cols-2">
          <EvidenceChart
            points={credential.evidence}
            line={credential.alarmLine}
            now={credential.logOdds ?? 0}
          />
          <UsageChart points={credential.usage} />
        </div>
      </div>
    </section>
  );
}
