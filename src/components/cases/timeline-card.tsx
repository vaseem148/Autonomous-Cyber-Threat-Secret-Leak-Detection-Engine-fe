'use client';

import { useTranslations } from 'next-intl';
import { type FormEvent, useId, useMemo, useState } from 'react';
import { Stamp, type StampTone } from '@/components/stamp';
import { Problem } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Textarea } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import type { Case, CaseEvent } from '@/lib/api/types';
import { useFresh } from '@/lib/hooks/use-fresh';
import { useText } from '@/lib/text';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';
import { useWho } from './case-signs';
import { CloseCase } from './closing';
import { groupEvents, type Moment, openQuestion } from './timeline';
import { useCaseAction } from './use-case-action';

type Look =
  'alarm' | 'hit' | 'over' | 'question' | 'answered' | 'step' | 'decided' | 'aside' | 'note';

const LOOKS: Record<string, Look> = {
  alarm: 'alarm',
  decoy: 'hit',
  revoked: 'over',
  closed: 'over',
  decided: 'decided',
  options: 'aside',
};

/** The square on the line. Filled where something was decided or changed. */
const SQUARES: Record<Look, string> = {
  alarm: 'border-alarm bg-alarm',
  hit: 'border-alarm bg-alarm',
  over: 'border-safe bg-safe',
  question: 'border-foreground bg-foreground',
  decided: 'border-foreground bg-foreground',
  answered: 'border-foreground bg-card',
  step: 'border-axis bg-card',
  aside: 'border-axis bg-card',
  note: 'border-foreground bg-mark',
};

const STAMPS: Partial<Record<Look, StampTone>> = {
  alarm: 'alarm',
  over: 'safe',
  question: 'wait',
  answered: 'quiet',
  note: 'ink',
};

/** Everything that happened, from the first line of code to the dead key, and the note field. */
export function TimelineCard({ item }: { item: Case }) {
  const t = useTranslations('cases');
  const format = useFormat();
  const { workspace, canEdit } = useWorkspace();
  const { events, status } = item;
  const days = useMemo(
    () => groupEvents(events, workspace.utcOffsetMinutes),
    [events, workspace.utcOffsetMinutes],
  );
  const fresh = useFresh(events.map((event) => event.id));
  const question = openQuestion(events, status);
  return (
    <Card data-timeline={events.length}>
      <CardHeader title={t('timeline')} />
      <CardContent className="space-y-4">
        {days.map((day) => (
          <section key={day.key} aria-label={format.weekday(day.key)}>
            <h3 className="border-b pb-1.5 caps text-muted-foreground">
              {format.weekday(day.key)}
            </h3>
            <ol className="pt-1.5">
              {day.moments.map((moment) => (
                <MomentRow key={moment.key} moment={moment} fresh={fresh} question={question} />
              ))}
            </ol>
          </section>
        ))}
      </CardContent>
      {canEdit && status !== 'closed' ? <NoteForm id={item.id} /> : null}
      <CloseCase item={item} />
    </Card>
  );
}

/** One line runs through all steps of a day, also through the names on a phone. */
const LINE =
  'relative ps-6 before:absolute before:inset-y-0 before:start-1 before:w-px before:bg-axis';

function MomentRow({
  moment,
  fresh,
  question,
}: {
  moment: Moment;
  fresh: ReadonlySet<number>;
  question: number | null;
}) {
  const format = useFormat();
  const who = useWho();
  return (
    <li className="sm:grid sm:grid-cols-[7.5rem_minmax(0,1fr)]">
      <p
        className={cn(
          LINE,
          'flex items-baseline gap-x-2 pt-2 text-sm sm:block sm:ps-0 sm:pe-4 sm:pt-1.5 sm:before:hidden',
        )}
      >
        <time dateTime={moment.at} className="block font-bold whitespace-nowrap tabular">
          {format.time(moment.at)}
        </time>
        <span className="block text-xs wrap-anywhere text-muted-foreground">
          <bdi>{who(moment.by)}</bdi>
        </span>
      </p>
      <ol className={LINE}>
        {moment.events.map((event) => (
          <Step
            key={event.id}
            event={event}
            look={lookOf(event, question)}
            fresh={fresh.has(event.id)}
          />
        ))}
      </ol>
    </li>
  );
}

function lookOf(event: CaseEvent, question: number | null): Look {
  if (event.kind === 'asked') return event.id === question ? 'question' : 'answered';
  if (event.kind === 'note') return event.data.written === true ? 'note' : 'step';
  return LOOKS[event.kind] ?? 'step';
}

const STAMP_WORDS = ['alarm', 'asked', 'revoked', 'closed', 'note'] as const;

function Step({ event, look, fresh }: { event: CaseEvent; look: Look; fresh: boolean }) {
  const t = useTranslations('cases');
  const t2 = useText();
  const tone = STAMPS[look];
  const word = STAMP_WORDS.find((kind) => kind === event.kind);
  return (
    <li
      data-event={event.kind}
      data-fresh={fresh || undefined}
      className={cn('relative -ms-6 py-1.5 ps-6 text-sm', fresh && 'animate-noted')}
    >
      <span
        className={cn('absolute start-0 top-[0.8rem] size-2.25 border', SQUARES[look])}
        aria-hidden
      />
      <div
        className={cn(
          'text-pretty',
          look === 'alarm' && '-ms-1 border-s-2 border-alarm bg-alarm-soft px-3 py-2 font-medium',
          look === 'aside' && 'text-muted-foreground',
          look === 'decided' && 'font-semibold',
        )}
      >
        {tone && word ? (
          <Stamp tone={tone} className="me-2">
            {t(`stamps.${word}`)}
          </Stamp>
        ) : null}
        {look === 'note' ? (
          <span className="raw-text">{event.text.en}</span>
        ) : (
          <span>{t2(event.text)}</span>
        )}
      </div>
    </li>
  );
}

const SHORTEST = 2;
const LONGEST = 500;

function NoteForm({ id }: { id: string }) {
  const t = useTranslations('cases');
  const field = useId();
  const [text, setText] = useState('');
  const { mutate, isPending, error } = useCaseAction<{ text: string }>(id, 'note');
  const ready = text.trim().length >= SHORTEST;
  const send = (event: FormEvent) => {
    event.preventDefault();
    if (ready) mutate({ text: text.trim() }, { onSuccess: () => setText('') });
  };
  return (
    <form onSubmit={send} className="border-t px-4 py-4 sm:px-5">
      <Field label={t('noteLabel')} htmlFor={field} hint={t('noteHint')}>
        <Textarea
          id={field}
          dir="auto"
          value={text}
          maxLength={LONGEST}
          onChange={(event) => setText(event.target.value)}
        />
      </Field>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          size="sm"
          variant="outline"
          data-action="note"
          disabled={!ready || isPending}
        >
          {t('noteSend')}
        </Button>
        <Problem error={error} />
      </div>
    </form>
  );
}
