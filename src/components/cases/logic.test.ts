import { describe, expect, it } from 'vitest';
import type { Case, CaseAction, CaseEvent, Option, OptionKind } from '@/lib/api/types';
import { formatDuration } from '@/lib/format';
import { after } from './after';
import { cheapestHour, mostOf, partsOf, printed } from './costs';
import { choicesOf, closingsOf, movesOf, phaseOf, shareOver } from './phase';
import { evidenceOf, groupEvents, lastSteps, openQuestion } from './timeline';

const text = { en: 'x', ar: 'x' };

const action = (kind: OptionKind, status: CaseAction['status'], more = {}): CaseAction => ({
  id: `${kind}-${status}`,
  kind,
  title: text,
  status,
  proposedAt: '2026-12-20T08:00:00Z',
  decidedAt: null,
  decidedBy: null,
  dueAt: null,
  doneAt: null,
  whyAsk: null,
  ...more,
});

let nextId = 1;
const event = (kind: string, at: string, more: Partial<CaseEvent> = {}): CaseEvent => ({
  id: nextId++,
  at,
  kind,
  by: 'kashif',
  text,
  data: {},
  ...more,
});

const option = (kind: OptionKind, downtimeCost: number, theftCost: number, possible = true) =>
  ({ kind, downtimeCost, theftCost, total: downtimeCost + theftCost, possible }) as Option;

const ALL = [option('revoke', 900, 0), option('rotate', 20, 80), option('wait', 40, 500)];

/** A case as far as these functions look at it. */
function aCase(
  status: Case['status'],
  actions: CaseAction[],
  { options = ALL, known = true, kind = 'leak' as Case['kind'], events = [] as CaseEvent[] } = {},
) {
  return {
    kind,
    status,
    actions,
    events,
    plan: known ? { options } : null,
    credential: known ? {} : null,
  } as unknown as Case;
}

const chosen = (item: Case, canEdit = true) => [...choicesOf(item, canEdit)];

describe('phaseOf', () => {
  it('follows a case from the question to the dead key', () => {
    const asked = action('rotate', 'proposed');
    const running = action('rotate', 'running');
    const done = action('rotate', 'done');
    expect(phaseOf(aCase('waiting', [asked]))).toEqual({ name: 'asking', action: asked });
    expect(phaseOf(aCase('working', [running]))).toEqual({ name: 'running', action: running });
    expect(phaseOf(aCase('closed', [done]))).toEqual({ name: 'done', action: done });
  });

  it('looks at the newest action, not at the ones it replaced', () => {
    const old = action('rotate', 'replaced');
    const now = action('revoke', 'running');
    expect(phaseOf(aCase('working', [old, now]))).toEqual({ name: 'running', action: now });
  });

  it('knows a no from a false alarm', () => {
    const no = action('wait', 'refused', { decidedBy: 'Omar Haddad' });
    expect(phaseOf(aCase('open', [no]))).toEqual({ name: 'undecided', refused: no });
    const closed = event('closed', '2026-12-20T09:00:00Z', { data: { reason: 'false_alarm' } });
    expect(phaseOf(aCase('closed', [no], { events: [closed] }))).toEqual({
      name: 'set_aside',
      event: closed,
    });
  });

  it('has nothing to decide about a decoy', () => {
    expect(phaseOf(aCase('open', [], { kind: 'decoy', known: false })).name).toBe('nothing');
  });
});

describe('choicesOf', () => {
  it('offers what is possible, and nothing to a viewer', () => {
    const asked = [action('rotate', 'proposed')];
    expect(chosen(aCase('waiting', asked))).toEqual(['revoke', 'rotate', 'wait']);
    expect(chosen(aCase('waiting', asked), false)).toEqual([]);
    const single = [ALL[0], option('rotate', 20, 80, false), ALL[2]];
    expect(chosen(aCase('waiting', asked, { options: single }))).toEqual(['revoke', 'wait']);
  });

  it('can only revoke a key that the vault does not know', () => {
    const asked = [action('revoke', 'proposed')];
    expect(chosen(aCase('waiting', asked, { known: false }))).toEqual(['revoke']);
  });

  it('lets a person choose again after a no', () => {
    expect(chosen(aCase('open', [action('wait', 'refused')]))).toHaveLength(3);
  });

  it('makes a running action only faster', () => {
    const running = (kind: OptionKind) => chosen(aCase('working', [action(kind, 'running')]));
    expect(running('wait')).toEqual(['revoke', 'rotate']);
    expect(running('rotate')).toEqual(['revoke']);
    expect(running('revoke')).toEqual([]);
  });

  it('ends with the case', () => {
    expect(chosen(aCase('closed', [action('revoke', 'done')]))).toEqual([]);
    expect(chosen(aCase('closed', [action('revoke', 'refused')]))).toEqual([]);
    expect(chosen(aCase('open', [], { kind: 'decoy', known: false }))).toEqual([]);
  });
});

describe('closingsOf', () => {
  const known = aCase('waiting', []);
  const unknown = aCase('waiting', [], { known: false });
  it('does not offer what the API refuses', () => {
    expect(closingsOf(known, true, true)).toEqual(['false_alarm']);
    expect(closingsOf(unknown, true, true)).toEqual(['handled', 'false_alarm']);
    expect(closingsOf(known, true, false)).toEqual(['handled', 'false_alarm']);
    expect(closingsOf(aCase('open', [], { kind: 'decoy', known: false }), true, true)).toEqual([
      'handled',
    ]);
    expect(closingsOf(known, false, false)).toEqual([]);
    expect(closingsOf(aCase('closed', []), true, false)).toEqual([]);
  });
});

describe('movesOf', () => {
  it('ticks off the services that moved since the decision', () => {
    const events = [
      event('used_by', '2026-12-20T08:00:00Z', { data: { services: ['orders-api', 'dispatch'] } }),
      event('moved', '2026-12-20T07:30:00Z', { data: { service: 'dispatch' } }),
      event('moved', '2026-12-20T09:30:00Z', { data: { service: 'orders-api' } }),
      event('moved', '2026-12-20T10:00:00Z', { data: { service: 'late-one' } }),
    ];
    expect(movesOf(events, { decidedAt: '2026-12-20T09:00:00Z' })).toEqual([
      { name: 'orders-api', at: '2026-12-20T09:30:00Z' },
      { name: 'dispatch', at: null },
      { name: 'late-one', at: '2026-12-20T10:00:00Z' },
    ]);
    expect(movesOf([], { decidedAt: null })).toEqual([]);
  });
});

describe('shareOver', () => {
  const run = { decidedAt: '2026-12-20T08:00:00Z', dueAt: '2026-12-20T10:00:00Z' };
  const at = (iso: string) => Date.parse(iso);
  it('runs from the decision to the moment the key dies, and not beyond', () => {
    expect(shareOver(run, at('2026-12-20T08:30:00Z'))).toBe(0.25);
    expect(shareOver(run, at('2026-12-20T07:00:00Z'))).toBe(0);
    expect(shareOver(run, at('2026-12-20T23:00:00Z'))).toBe(1);
  });
  it('is zero while the end or the time is not known', () => {
    expect(shareOver({ ...run, dueAt: null }, at('2026-12-20T09:00:00Z'))).toBe(0);
    expect(shareOver(run, 0)).toBe(0);
  });
});

describe('costs', () => {
  it('rounds like the sentences of the API', () => {
    const totals = [91, 998, 5_999, 14_986, 1_602_740].map(
      (theftCost) => printed({ theftCost, downtimeCost: 0 }).total,
    );
    expect(totals).toEqual([91, 998, 6_000, 14_990, 1_603_000]);
  });

  it('prints parts that add up, the smaller one as exact as the sum allows', () => {
    expect(printed({ theftCost: 5_022, downtimeCost: 977 })).toEqual({
      theft: 5_020,
      downtime: 980,
      total: 6_000,
    });
    // Rounded one by one these would be 928,000 and 11,000 of 938,000.
    expect(printed({ theftCost: 927_521, downtimeCost: 10_751 })).toEqual({
      theft: 927_000,
      downtime: 11_000,
      total: 938_000,
    });
    expect(printed({ theftCost: 0, downtimeCost: 10_980 }).theft).toBe(0);
    expect(printed({ theftCost: 62_182, downtimeCost: 201 }, 62_384).total).toBe(62_380);
  });

  it('puts all options on one scale and leaves out what is not possible', () => {
    const options = [option('revoke', 400, 0), option('rotate', 10, 9_000, false)];
    expect(mostOf(options)).toBe(400);
    expect(mostOf([...options, option('wait', 200, 600)])).toBe(800);
    expect(partsOf(option('wait', 200, 600), 800)).toEqual({ downtime: 25, theft: 75 });
    expect(partsOf(option('revoke', 0, 0), 0)).toEqual({ downtime: 0, theft: 0 });
  });

  it('finds the cheapest hour by the sum of both, the earliest of equals', () => {
    const curve = [
      [900, 0],
      [100, 250],
      [50, 300],
      [10, 900],
    ].map(([downtimeCost, theftCost], hour) => ({ hour, downtimeCost, theftCost }));
    expect(cheapestHour(curve)).toBe(1);
    expect(cheapestHour([])).toBe(0);
  });
});

describe('groupEvents', () => {
  const GULF = 240;
  it('writes the time and the name once for steps of one minute and one person', () => {
    const days = groupEvents(
      [
        event('found', '2026-12-20T08:00:06Z'),
        event('facts', '2026-12-20T08:00:59Z'),
        event('asked', '2026-12-20T08:01:00Z'),
        event('decided', '2026-12-20T08:01:20Z', { by: 'Omar Haddad' }),
        event('started', '2026-12-20T08:01:21Z'),
      ],
      GULF,
    );
    expect(days).toHaveLength(1);
    expect(days[0].moments.map((m) => [m.by, m.events.map((e) => e.kind)])).toEqual([
      ['kashif', ['found', 'facts']],
      ['kashif', ['asked']],
      ['Omar Haddad', ['decided']],
      ['kashif', ['started']],
    ]);
  });

  it('starts a new day at midnight of the company, not of London', () => {
    const events = [
      event('found', '2026-12-20T19:59:30Z'),
      event('moved', '2026-12-20T20:00:10Z'),
      event('closed', '2026-12-21T01:00:00Z'),
    ];
    expect(groupEvents(events, GULF).map((day) => [day.key, day.moments.length])).toEqual([
      ['2026-12-20', 1],
      ['2026-12-21', 2],
    ]);
    expect(groupEvents(events, 0)).toHaveLength(2);
    expect(groupEvents([], GULF)).toEqual([]);
  });
});

describe('lastSteps', () => {
  const ids = (found: CaseEvent[]) => found.map((item) => item.id);
  const made = event('started', '2026-12-20T08:00:01Z');
  const dead = event('revoked', '2026-12-20T09:00:00Z');
  const out = event('revoked', '2026-12-20T09:00:01Z');
  const alsoOut = event('revoked', '2026-12-20T09:00:01Z');
  const all = [made, dead, out, alsoOut];
  it('says what stops and that a stranger is locked out, once', () => {
    expect(ids(lastSteps(all, 'revoked'))).toEqual([dead.id, out.id]);
  });
  it('leaves out what belongs to an earlier decision', () => {
    expect(ids(lastSteps(all, 'started', '2026-12-20T08:00:00Z'))).toEqual([made.id]);
    expect(lastSteps(all, 'started', '2026-12-20T08:30:00Z')).toEqual([]);
    expect(lastSteps([], 'started')).toEqual([]);
  });
});

describe('evidenceOf', () => {
  const seen = [
    event('evidence', '2026-12-20T08:00:00Z', { data: { logOdds: 1.2 } }),
    event('alarm', '2026-12-20T09:00:00Z', { data: { logOdds: 6.1 } }),
    event('closed', '2026-12-20T10:00:00Z', { data: { reason: 'handled' } }),
  ];
  const credential = {} as Case['credential'];
  it('is the current one, and after the end what the case noted last', () => {
    expect(evidenceOf({ credential, logOdds: 2.4, events: seen })).toBe(2.4);
    expect(evidenceOf({ credential, logOdds: null, events: seen })).toBe(6.1);
    expect(evidenceOf({ credential, logOdds: null, events: [] })).toBe(0);
  });
  it('is not known for a key that the vault does not know', () => {
    expect(evidenceOf({ credential: null, logOdds: null, events: seen })).toBeNull();
  });
});

describe('after', () => {
  const behind = (hours: number, locale: 'en' | 'ar') =>
    after(formatDuration(hours * 3_600_000, locale));
  it('gives two of something its Arabic ending behind "after"', () => {
    expect(behind(2, 'ar')).toContain('ساعتين');
    expect(behind(50, 'ar')).toMatch(/يومين.*ساعتين/);
    expect(behind(2 / 60, 'ar')).toContain('دقيقتين');
    expect(behind(2 / 3600, 'ar')).toContain('ثانيتين');
  });
  it('leaves every other length alone', () => {
    for (const hours of [1, 3, 11, 24]) {
      expect(behind(hours, 'ar')).toBe(formatDuration(hours * 3_600_000, 'ar'));
    }
    expect(behind(2, 'en')).toBe('2 h');
  });
});

describe('openQuestion', () => {
  it('is the last question, as long as the case waits', () => {
    const events = [
      event('asked', '2026-12-20T08:00:00Z'),
      event('alarm', '2026-12-20T09:00:00Z'),
      event('asked', '2026-12-20T09:00:02Z'),
    ];
    expect(openQuestion(events, 'waiting')).toBe(events[2].id);
    expect(openQuestion(events, 'working')).toBeNull();
  });
});
