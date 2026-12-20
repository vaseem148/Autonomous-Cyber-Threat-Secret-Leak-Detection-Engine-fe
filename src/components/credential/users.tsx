'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { Ago } from '@/components/ago';
import { ConfirmButton } from '@/components/confirm';
import { Stamp, type StampTone } from '@/components/stamp';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Table, Td, Th } from '@/components/ui/table';
import { useRouter } from '@/i18n/navigation';
import { api } from '@/lib/api/client';
import type { Actor, Credential, Standing } from '@/lib/api/types';
import { formatCaseNumber } from '@/lib/format';
import { useWidth } from '@/lib/hooks/use-width';
import { useWsMutation } from '@/lib/queries';
import { useText } from '@/lib/text';
import { useFormat } from '@/lib/use-format';
import { useWorkspace } from '@/lib/workspace';

const TONES: Record<Standing, StampTone> = { ours: 'safe', watched: 'ink', stranger: 'alarm' };

/** From this width on the users are a table, below it a list. */
const TABLE_FROM = 760;

/**
 * Who uses a key: a card with one line per user, strangers first. People who may edit can overrule
 * the evidence in both directions. `caseId` is the case on whose page this stands, if any.
 */
export function Users({
  actors,
  canEdit,
  caseId = null,
}: {
  actors: readonly Actor[];
  canEdit: boolean;
  caseId?: string | null;
}) {
  const t = useTranslations('credential');
  const [ref, width] = useWidth();
  const [all, setAll] = useState(false);
  // Visitors of months ago would hide the few who matter now.
  const active = actors.filter((actor) => actor.calls > 0 || actor.standing === 'stranger');
  const shown = all || !active.length ? actors : active;
  const rest = actors.length - shown.length;
  return (
    <Card data-users={actors.length}>
      <CardHeader title={t('users')} note={t(actors.length ? 'usersNote' : 'usersNone')} />
      <div ref={ref}>
        {!width || !actors.length ? null : width >= TABLE_FROM ? (
          <UserTable actors={shown} canEdit={canEdit} caseId={caseId} />
        ) : (
          <UserList actors={shown} canEdit={canEdit} caseId={caseId} />
        )}
      </div>
      {rest ? (
        <CardContent className="border-t pt-3">
          <Button variant="link" size="sm" data-action="all-users" onClick={() => setAll(true)}>
            {t('showQuiet', { count: rest })}
          </Button>
        </CardContent>
      ) : null}
    </Card>
  );
}

interface ListProps {
  actors: readonly Actor[];
  canEdit: boolean;
  caseId: string | null;
}

function UserTable({ actors, canEdit, caseId }: ListProps) {
  const t = useTranslations('credential');
  const format = useFormat();
  return (
    <Table label={t('users')}>
      <thead>
        <tr>
          <Th className="ps-4 sm:ps-5">{t('user')}</Th>
          <Th>{t('network')}</Th>
          <Th>{t('firstSeen')}</Th>
          <Th>{t('lastSeen')}</Th>
          <Th end>{t('calls')}</Th>
          <Th>{t('standing')}</Th>
          {canEdit ? (
            <Th className="pe-4 sm:pe-5">
              <span className="sr-only">{t('answer')}</span>
            </Th>
          ) : null}
        </tr>
      </thead>
      <tbody>
        {actors.map((actor) => (
          <tr key={actor.id} data-actor={actor.standing}>
            <Th scope="row" className="ps-4 sm:ps-5">
              <Name actor={actor} />
            </Th>
            <Td>
              <Network actor={actor} />
            </Td>
            <Td className="whitespace-nowrap">
              <time dateTime={actor.firstSeenAt} title={format.dateTime(actor.firstSeenAt)}>
                {format.date(actor.firstSeenAt)}
              </time>
            </Td>
            <Td className="whitespace-nowrap">
              <Ago at={actor.lastSeenAt} />
            </Td>
            <Td end>
              <Calls actor={actor} />
            </Td>
            <Td>
              <StandingStamp actor={actor} />
            </Td>
            {canEdit ? (
              <Td className="pe-4 sm:pe-5">
                <Answer actor={actor} caseId={caseId} className="justify-end" />
              </Td>
            ) : null}
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

function UserList({ actors, canEdit, caseId }: ListProps) {
  const t = useTranslations('credential');
  const format = useFormat();
  return (
    <ul aria-label={t('users')} className="divide-y border-t">
      {actors.map((actor) => (
        <li
          key={actor.id}
          data-actor={actor.standing}
          className="space-y-2.5 px-4 py-3 text-sm sm:px-5"
        >
          <div className="flex items-start justify-between gap-3">
            <span className="min-w-0 font-semibold">
              <Name actor={actor} />
            </span>
            <StandingStamp actor={actor} end />
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 [&_dt]:caps [&_dt]:text-muted-foreground">
            <div className="min-w-0">
              <dt>{t('network')}</dt>
              <dd>
                <Network actor={actor} />
              </dd>
            </div>
            <div className="min-w-0">
              <dt>{t('calls')}</dt>
              <dd className="font-mono text-xs/5 tabular">
                <Calls actor={actor} />
              </dd>
            </div>
            <div className="min-w-0">
              <dt>{t('firstSeen')}</dt>
              <dd>{format.date(actor.firstSeenAt)}</dd>
            </div>
            <div className="min-w-0">
              <dt>{t('lastSeen')}</dt>
              <dd>
                <Ago at={actor.lastSeenAt} />
              </dd>
            </div>
          </dl>
          {canEdit ? <Answer actor={actor} caseId={caseId} /> : null}
        </li>
      ))}
    </ul>
  );
}

function Name({ actor }: { actor: Actor }) {
  const t = useTranslations('credential');
  return (
    <>
      <span className="block wrap-anywhere whitespace-normal">
        <bdi>{actor.name}</bdi>
      </span>
      <span className="flex flex-wrap gap-x-2 text-xs font-normal whitespace-normal text-muted-foreground">
        {t(`kinds.${actor.kind}`)}
        {actor.agent ? (
          <bdi className="font-mono wrap-anywhere" dir="ltr">
            {actor.agent}
          </bdi>
        ) : null}
      </span>
    </>
  );
}

function Network({ actor }: { actor: Actor }) {
  const t2 = useText();
  return (
    <>
      <span className="block wrap-anywhere">
        <bdi>{actor.network}</bdi>
      </span>
      <span className="block text-xs text-muted-foreground">{t2(actor.networkKind)}</span>
    </>
  );
}

function Calls({ actor }: { actor: Actor }) {
  const t = useTranslations('credential');
  const format = useFormat();
  return (
    <>
      {format.number(actor.calls)}
      {actor.denied ? (
        <span className="block font-sans text-muted-foreground">
          {t('denied', { count: format.number(actor.denied) })}
        </span>
      ) : null}
    </>
  );
}

function StandingStamp({ actor, end = false }: { actor: Actor; end?: boolean }) {
  const t = useTranslations('credential');
  return (
    <span className={end ? 'flex shrink-0 flex-col items-end gap-1' : 'flex flex-col gap-1'}>
      <Stamp tone={TONES[actor.standing]}>{t(`standings.${actor.standing}`)}</Stamp>
      {actor.trustedBy ? (
        <span className="text-xs text-muted-foreground">
          {t('trustedBy', { name: actor.trustedBy })}
        </span>
      ) : null}
    </span>
  );
}

/** A person knows better than the evidence. What follows can be large, so each answer asks once. */
function Answer({
  actor,
  caseId,
  className,
}: {
  actor: Actor;
  caseId: string | null;
  className?: string;
}) {
  const t = useTranslations('credential');
  const router = useRouter();
  const { workspace } = useWorkspace();
  const say = useWsMutation((ours: boolean) =>
    api<Credential>(`/actors/${actor.id}/standing`, { method: 'POST', body: { ours } }),
  );
  const raiseAlarm = async () => {
    const { caseId: opened, caseNumber } = await say.mutateAsync(false);
    if (!opened || opened === caseId) return;
    toast(t('caseOpened', { number: formatCaseNumber(caseNumber ?? 0) }), {
      duration: 10_000,
      action: { label: t('toCase'), onClick: () => router.push(`/cases/${opened}`) },
    });
  };
  // The services of the demo company are its own beyond doubt, and the API says so too.
  const certain = actor.kind === 'service' && workspace.isSimulated;
  return (
    <div className={`flex flex-wrap gap-1.5 ${className ?? ''}`}>
      {actor.standing !== 'ours' ? (
        <ConfirmButton
          size="sm"
          action="say-ours"
          title={t('oursTitle')}
          body={t(caseId ? 'oursBodyCase' : 'oursBody', { network: actor.network })}
          confirm={t('sayOurs')}
          onConfirm={() => say.mutateAsync(true)}
        >
          {t('sayOurs')}
        </ConfirmButton>
      ) : null}
      {actor.standing !== 'stranger' && !certain ? (
        <ConfirmButton
          size="sm"
          variant="alarm"
          confirmVariant="alarm"
          action="say-stranger"
          title={t('strangerTitle')}
          body={t('strangerBody', { network: actor.network })}
          confirm={t('sayStranger')}
          onConfirm={raiseAlarm}
        >
          {t('sayStranger')}
        </ConfirmButton>
      ) : null}
    </div>
  );
}
