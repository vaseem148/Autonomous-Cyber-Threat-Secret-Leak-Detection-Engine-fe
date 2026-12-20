'use client';

import { CheckIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Stamp } from '@/components/stamp';
import { Locked, Problem } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { Case, CaseAction, CaseEvent, OptionKind } from '@/lib/api/types';
import { useClock } from '@/lib/clock';
import { useText } from '@/lib/text';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';
import { after } from './after';
import { CloseButton } from './closing';
import { OptionList } from './option-list';
import { choicesOf, closingsOf, movesOf, type Phase, phaseOf, shareOver } from './phase';
import { lastSteps } from './timeline';
import { useCaseAction } from './use-case-action';

/**
 * The decision about the key: what Kashif proposes or what is being done, and below it every way
 * out with its expected cost.
 */
export function DecisionCard({ item }: { item: Case }) {
  const t = useTranslations('cases');
  const tc = useTranslations('common');
  const format = useFormat();
  const { canEdit } = useWorkspace();
  const decide = useCaseAction<{ kind: OptionKind }>(item.id, 'decide');
  const refuse = useCaseAction(item.id, 'refuse');
  const phase = phaseOf(item);
  const choices = choicesOf(item, canEdit);
  const busy = decide.isPending || refuse.isPending;
  const asking = phase.name === 'asking';
  const open = asking || phase.name === 'undecided' || phase.name === 'running';
  const choose = (kind: OptionKind) => {
    refuse.reset();
    decide.mutate({ kind });
  };

  return (
    <Card data-phase={phase.name}>
      {/* A question is covered in ink like the stamp "Waiting for you": somebody has to act. */}
      <div
        aria-live="polite"
        className={cn(
          'px-4 py-4 sm:px-5 sm:py-5',
          asking && 'bg-bar text-background [--ring:var(--background)]',
        )}
      >
        <p className={cn('caps', asking ? 'text-background/70' : 'text-muted-foreground')}>
          {t('decision')}
        </p>
        <Stand item={item} phase={phase} />
        {asking && choices.has(phase.action.kind) ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              data-action="yes"
              disabled={busy}
              onClick={() => choose(phase.action.kind)}
              className="bg-background text-foreground not-disabled:hover:bg-background/85"
            >
              {t('yes')}
            </Button>
            <Button
              variant="outline"
              data-action="no"
              disabled={busy}
              onClick={() => {
                decide.reset();
                refuse.mutate();
              }}
              className="border-background/50 bg-transparent not-disabled:hover:bg-background/15"
            >
              {t('no')}
            </Button>
          </div>
        ) : null}
      </div>
      {open && !canEdit ? (
        <Locked className="border-t px-4 py-2.5 text-xs sm:px-5">{tc('viewerOnly')}</Locked>
      ) : null}
      {decide.error || refuse.error ? (
        <div className="border-t px-4 py-2.5 sm:px-5">
          <Problem error={decide.error ?? refuse.error} />
        </div>
      ) : null}
      {item.plan ? (
        <section className="border-t px-4 pt-4 pb-1 sm:px-5">
          <h3 className="font-bold">{t('options')}</h3>
          <p className="mt-0.5 mb-3 text-sm text-muted-foreground">
            {t('optionsNote', { at: format.dateTime(item.plan.at) })}
          </p>
          <OptionList
            plan={item.plan}
            chosen={phase.name === 'running' || phase.name === 'done' ? phase.action.kind : null}
            // The proposed one has its button above, next to the question.
            choices={
              asking ? new Set([...choices].filter((kind) => kind !== phase.action.kind)) : choices
            }
            verb={phase.name === 'undecided' ? 'choose' : 'instead'}
            busy={busy}
            onChoose={choose}
          />
        </section>
      ) : open ? (
        <section className="border-t px-4 py-4 sm:px-5">
          <h3 className="font-bold">{t('options')}</h3>
          <p className="mt-0.5 max-w-2xl text-sm text-pretty text-muted-foreground">
            {t('noCosts')}
          </p>
          {phase.name === 'undecided' && choices.has('revoke') ? (
            <Button
              variant="outline"
              size="sm"
              data-choose="revoke"
              disabled={busy}
              onClick={() => choose('revoke')}
              className="mt-3"
            >
              {phase.refused ? <ActionTitle action={phase.refused} /> : t('choose')}
            </Button>
          ) : null}
        </section>
      ) : null}
    </Card>
  );
}

const ActionTitle = ({ action }: { action: CaseAction }) => useText()(action.title);

const Heading = ({ children }: { children: ReactNode }) => (
  <h2 className="mt-1 text-xl font-bold text-balance">{children}</h2>
);

/** How the decision stands, in words. */
function Stand({ item, phase }: { item: Case; phase: Phase }) {
  const t = useTranslations('cases');
  const t2 = useText();
  const { canEdit, workspace } = useWorkspace();
  switch (phase.name) {
    case 'asking':
      return (
        <>
          <Heading>{t('proposes', { option: t2(phase.action.title) })}</Heading>
          {phase.action.whyAsk ? (
            <p className="mt-1.5 max-w-2xl text-sm text-pretty">
              <span className="font-semibold">{t('whyAsks')}</span> {t2(phase.action.whyAsk)}
            </p>
          ) : null}
        </>
      );
    case 'running':
      return (
        <>
          <Heading>{t('running', { option: t2(phase.action.title) })}</Heading>
          <p className="mt-1.5 max-w-2xl text-sm text-pretty text-muted-foreground">
            <DecidedBy action={phase.action} />{' '}
            <Told events={item.events} kinds={['started']} since={phase.action.decidedAt} />
          </p>
          {phase.action.kind === 'rotate' ? <Moves item={item} action={phase.action} /> : null}
          {phase.action.dueAt ? (
            <Countdown action={phase.action} />
          ) : closingsOf(item, canEdit, workspace.isSimulated).includes('handled') ? (
            <div className="mt-4">
              <CloseButton item={item} reason="handled" variant="default" size="default" />
            </div>
          ) : null}
        </>
      );
    case 'done':
      return (
        <>
          <Heading>
            {t('done', { option: t2(phase.action.title) })}{' '}
            {item.events.some((event) => event.kind === 'revoked') ? (
              <Stamp tone="safe" className="ms-1 align-[0.3em]">
                {t('keyDead')}
              </Stamp>
            ) : null}
          </Heading>
          <p className="mt-1.5 max-w-2xl text-sm text-pretty">
            <Told events={item.events} kinds={['revoked', 'closed']} />
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            <DecidedBy action={phase.action} />
          </p>
        </>
      );
    case 'undecided':
      return (
        <>
          <Heading>{t('staysAlive')}</Heading>
          <p className="mt-1.5 max-w-2xl text-sm text-pretty text-muted-foreground">
            {phase.refused?.decidedBy ? <Told events={item.events} kinds={['decided']} /> : null}{' '}
            {t(canEdit ? 'stillOpen' : 'noDecision')}
          </p>
        </>
      );
    case 'set_aside': {
      const handled = phase.event?.data.reason === 'handled';
      return (
        <>
          <Heading>{t(`setAside.${handled ? 'handled' : 'false_alarm'}`)}</Heading>
          {phase.event ? (
            <p className="mt-1.5 max-w-2xl text-sm text-pretty text-muted-foreground">
              {t2(phase.event.text)}
            </p>
          ) : null}
        </>
      );
    }
    case 'nothing':
      return (
        <>
          <Heading>{t('nothing')}</Heading>
          <p className="mt-1.5 max-w-2xl text-sm text-pretty text-muted-foreground">
            {t('nothingBody')}
          </p>
        </>
      );
  }
}

/** Sentences of the case itself. See `lastSteps` for which. */
function Told({
  events,
  kinds,
  since = null,
}: {
  events: readonly CaseEvent[];
  kinds: readonly string[];
  since?: string | null;
}) {
  const t2 = useText();
  return kinds
    .flatMap((kind) => lastSteps(events, kind, since))
    .map((event) => t2(event.text))
    .join(' ');
}

function DecidedBy({ action }: { action: CaseAction }) {
  const t = useTranslations('cases');
  const format = useFormat();
  if (!action.decidedAt || !action.decidedBy) return null;
  const at = format.dateTime(action.decidedAt);
  return action.decidedBy === 'kashif'
    ? t('decidedAlone', { at })
    : t('decidedBy', { name: action.decidedBy, at });
}

/** The services one by one, ticked off when they use the new key. */
function Moves({ item, action }: { item: Case; action: CaseAction }) {
  const t = useTranslations('cases');
  const format = useFormat();
  const moves = movesOf(item.events, action);
  if (!moves.length) return null;
  const done = moves.filter((move) => move.at).length;
  return (
    <div className="mt-4" data-moved={`${done}/${moves.length}`}>
      <p className="text-sm font-semibold">{t('moved', { done, total: moves.length })}</p>
      <ul className="mt-2 flex flex-wrap gap-px rounded-md border bg-border">
        {moves.map((move) => (
          <li
            key={move.name}
            data-done={move.at ? true : undefined}
            className="flex grow basis-48 items-start gap-2 bg-card px-3 py-2 text-sm"
          >
            <span
              className={cn(
                'mt-0.5 grid size-4 shrink-0 place-items-center border transition-colors duration-500',
                move.at ? 'border-safe bg-safe text-safe-ink' : 'border-input',
              )}
              aria-hidden
            >
              {move.at ? <CheckIcon className="size-3" strokeWidth={3.5} /> : null}
            </span>
            <span className="min-w-0">
              <span className="block font-medium wrap-anywhere">
                <bdi>{move.name}</bdi>
              </span>
              <span className="block text-xs text-muted-foreground tabular">
                {move.at ? format.time(move.at) : t('stillOld')}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** How long the old key still lives. Follows the clock of the company. */
function Countdown({ action }: { action: CaseAction }) {
  const t = useTranslations('cases');
  const format = useFormat();
  const now = useClock();
  if (!action.dueAt || !now) return null;
  const left = Date.parse(action.dueAt) - now;
  const share = shareOver(action, now);
  return (
    <div className="mt-4">
      <p className="text-sm font-semibold tabular">
        {left > 0
          ? t('dies', { time: format.time(action.dueAt), duration: after(format.duration(left)) })
          : t('dying')}
      </p>
      <div
        role="progressbar"
        aria-label={t('dead')}
        aria-valuenow={Math.round(share * 100)}
        className="mt-2 h-2 border border-foreground"
      >
        <div
          className="h-full bg-foreground transition-[width] duration-1000 ease-linear"
          style={{ width: `${share * 100}%` }}
        />
      </div>
    </div>
  );
}
