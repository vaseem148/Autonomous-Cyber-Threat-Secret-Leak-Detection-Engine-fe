import type { Case, CaseAction, CaseEvent, OptionKind } from '@/lib/api/types';

/** Where a case stands, as far as the decision about the key is concerned. */
export type Phase =
  /** A decoy opens nothing, so there is nothing to decide. */
  | { name: 'nothing' }
  /** Kashif proposes something and needs a person's yes. */
  | { name: 'asking'; action: CaseAction }
  /** Somebody said no, or nothing was proposed yet. The key stays alive. */
  | { name: 'undecided'; refused: CaseAction | null }
  | { name: 'running'; action: CaseAction }
  | { name: 'done'; action: CaseAction }
  /** Closed by a person while no key had to die: a false alarm, or handled somewhere else. */
  | { name: 'set_aside'; event: CaseEvent | null };

export function phaseOf(item: Pick<Case, 'kind' | 'status' | 'actions' | 'events'>): Phase {
  if (item.kind === 'decoy') return { name: 'nothing' };
  const last = (status: CaseAction['status']) =>
    item.actions.findLast((action) => action.status === status) ?? null;
  if (item.status === 'closed') {
    const action = last('done');
    if (action) return { name: 'done', action };
    const event = item.events.findLast((step) => step.kind === 'closed') ?? null;
    return { name: 'set_aside', event };
  }
  const running = last('running');
  if (running) return { name: 'running', action: running };
  const proposed = last('proposed');
  if (proposed) return { name: 'asking', action: proposed };
  return { name: 'undecided', refused: last('refused') };
}

/**
 * The options that the reader may choose now. Everything else would be refused by the API, so it
 * gets no button.
 */
export function choicesOf(
  item: Pick<Case, 'kind' | 'status' | 'actions' | 'events' | 'plan' | 'credential'>,
  canEdit: boolean,
): ReadonlySet<OptionKind> {
  const phase = phaseOf(item);
  if (!canEdit || phase.name === 'nothing' || phase.name === 'done' || phase.name === 'set_aside')
    return new Set();
  // Without the vault nobody knows who uses the key. It can only be revoked.
  const possible: OptionKind[] =
    item.credential && item.plan
      ? item.plan.options.filter((option) => option.possible).map((option) => option.kind)
      : ['revoke'];
  if (phase.name !== 'running') return new Set(possible);
  // What is under way can only be made faster: a key that is being switched off dies in a minute,
  // and services that are moving to a new key do not go back to wait for the night.
  const faster: Record<OptionKind, OptionKind[]> = {
    revoke: [],
    rotate: ['revoke'],
    wait: ['revoke', 'rotate'],
  };
  return new Set(possible.filter((kind) => faster[phase.action.kind].includes(kind)));
}

export type Closing = 'handled' | 'false_alarm';

/**
 * How the reader may close the case. In the demo company a key from the vault has to die first, and
 * then the case closes by itself.
 */
export function closingsOf(
  item: Pick<Case, 'kind' | 'status' | 'credential'>,
  canEdit: boolean,
  isSimulated: boolean,
): readonly Closing[] {
  if (!canEdit || item.status === 'closed') return [];
  if (item.kind === 'decoy') return ['handled'];
  return isSimulated && item.credential ? ['false_alarm'] : ['handled', 'false_alarm'];
}

/** Which services have moved to the second key since the decision, and when. */
export function movesOf(
  events: readonly CaseEvent[],
  action: Pick<CaseAction, 'decidedAt'>,
): { name: string; at: string | null }[] {
  const since = action.decidedAt ? Date.parse(action.decidedAt) : 0;
  const services = events.findLast((event) => event.kind === 'used_by')?.data.services;
  const moved = new Map(
    events
      .filter((event) => event.kind === 'moved' && Date.parse(event.at) >= since)
      .map((event) => [String(event.data.service), event.at]),
  );
  const names = new Set([
    ...(Array.isArray(services) ? services.map(String) : []),
    ...moved.keys(),
  ]);
  return [...names].map((name) => ({ name, at: moved.get(name) ?? null }));
}

/** How much of a running action is over, from 0 to 1. */
export function shareOver(action: Pick<CaseAction, 'decidedAt' | 'dueAt'>, now: number): number {
  if (!action.decidedAt || !action.dueAt || !now) return 0;
  const start = Date.parse(action.decidedAt);
  const length = Date.parse(action.dueAt) - start;
  return length > 0 ? Math.min(1, Math.max(0, (now - start) / length)) : 1;
}
