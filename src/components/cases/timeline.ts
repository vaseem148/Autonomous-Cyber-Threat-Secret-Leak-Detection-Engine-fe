import type { Case, CaseEvent } from '@/lib/api/types';
import { dayAt } from '@/lib/format';

/** Steps that one person (or Kashif) took within one minute. They stand under one time. */
export interface Moment {
  /** Id of its first event. */
  key: number;
  at: string;
  by: string;
  events: CaseEvent[];
}

export interface Day {
  /** Calendar day of the workspace, as "2026-11-30". */
  key: string;
  moments: Moment[];
}

const minuteOf = (iso: string) => Math.floor(Date.parse(iso) / 60_000);

/**
 * The first seconds of a case hold six or seven steps. With a time and a name on every line they
 * would read like a log, so both are written once for as long as they stay the same.
 */
export function groupEvents(events: readonly CaseEvent[], offset: number): Day[] {
  const days: Day[] = [];
  for (const event of events) {
    const key = dayAt(Date.parse(event.at), offset);
    let day = days.at(-1);
    if (day?.key !== key) {
      day = { key, moments: [] };
      days.push(day);
    }
    const moment = day.moments.at(-1);
    if (moment && moment.by === event.by && minuteOf(moment.at) === minuteOf(event.at))
      moment.events.push(event);
    else day.moments.push({ key: event.id, at: event.at, by: event.by, events: [event] });
  }
  return days;
}

/**
 * The evidence for a stranger (log10 of the odds), or null if nobody can know it. When a case is
 * closed the API has no current evidence any more. Then it is what the case itself noted last.
 */
export function evidenceOf(item: Pick<Case, 'credential' | 'logOdds' | 'events'>): number | null {
  if (!item.credential) return null;
  if (item.logOdds !== null) return item.logOdds;
  const noted = item.events.findLast((event) => typeof event.data.logOdds === 'number');
  return noted ? Number(noted.data.logOdds) : 0;
}

/**
 * What the case says about its last step of a kind. A key that dies has more than one sentence at
 * once: what stops, then who is locked out. One stranger is enough, the timeline has them all.
 * `since` leaves out what belongs to an earlier decision.
 */
export function lastSteps(
  events: readonly CaseEvent[],
  kind: string,
  since: string | null = null,
): CaseEvent[] {
  const from = since ? Date.parse(since) : -Infinity;
  const steps = events.filter((event) => event.kind === kind && Date.parse(event.at) >= from);
  const last = steps.at(-1);
  return last
    ? steps.filter((event) => Date.parse(last.at) - Date.parse(event.at) < 5_000).slice(0, 2)
    : [];
}

/** The question that still waits for an answer: the last one, unless something came after it. */
export function openQuestion(events: readonly CaseEvent[], status: string): number | null {
  if (status !== 'waiting') return null;
  return events.findLast((event) => event.kind === 'asked')?.id ?? null;
}
