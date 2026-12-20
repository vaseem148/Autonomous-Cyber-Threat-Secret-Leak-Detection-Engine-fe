'use client';

import { useState } from 'react';
import type { CaseRow, Commit, CredentialRow, Live } from '@/lib/api/types';
import { useRealtimeEvent } from '@/lib/realtime';
import { useWatchedKey } from '@/lib/watched';

/** A commit as `live.tick` sends it. The answer of the API has the same fields and a few more. */
export type CommitNews = Omit<Commit, 'id' | 'lines'>;

/** One row of "What is happening": new code, or somebody who used a key. */
export type Happened =
  { id: string; at: string; commit: CommitNews } | { id: string; at: string; row: CaseRow };

/** What the demo company sends every two seconds while its clock runs. */
interface Tick {
  clock: string;
  commits: CommitNews[];
  /** By the key of the credential, log10. Keys without any sign of a stranger are left out. */
  odds: Record<string, number>;
}

/** Below this nothing speaks for a stranger. The API leaves such keys out of its ticks. */
export const QUIET = 0.05;

const HOUR = 3_600_000;
const ROWS = 14;

const commitId = (commit: CommitNews) => `${commit.repository}@${commit.sha}`;

/** Everything that happened, newest first, nothing twice. */
export function newest(
  commits: readonly CommitNews[],
  cases: readonly CaseRow[],
  most: number = ROWS,
): Happened[] {
  const all = new Map<string, Happened>();
  for (const commit of commits) {
    const id = commitId(commit);
    all.set(id, { id, at: commit.at, commit });
  }
  for (const row of cases) {
    // A leak without a stranger is told by its commit already.
    if (row.kind === 'leak' && !row.alarmAt) continue;
    all.set(row.id, { id: row.id, at: row.alarmAt ?? row.openedAt, row });
  }
  return [...all.values()].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, most);
}

/**
 * Keys with the strongest signs first, so alarms lead. Quiet keys follow by name. The key that the
 * visitor watches comes before all others.
 */
export function orderOfKeys(
  credentials: readonly CredentialRow[],
  oddsOf: (credential: CredentialRow) => number,
  watched: string | null = null,
): string[] {
  const weight = (credential: CredentialRow) => {
    if (credential.name === watched) return Infinity;
    const odds = oddsOf(credential);
    return odds > QUIET ? odds : 0;
  };
  return [...credentials]
    .sort((a, b) => {
      const [first, second] = [weight(a), weight(b)];
      return first === second ? a.name.localeCompare(b.name, 'en') : second - first;
    })
    .map((credential) => credential.key);
}

/**
 * The newest case in which somebody used this key, if it was closed during the last 24 hours, which
 * is what a tile shows. Case rows name their key only in the title, in quotes.
 */
export const closedCase = (
  credential: CredentialRow,
  cases: readonly CaseRow[],
  now: number,
): CaseRow | null =>
  cases.find(
    (row) =>
      row.alarmAt &&
      row.closedAt &&
      now - Date.parse(row.closedAt) < 24 * HOUR &&
      row.title.en.includes(`“${credential.name}”`),
  ) ?? null;

/**
 * The answer of the API, kept fresh by the ticks of the demo company without asking again. A tick
 * from before a skipped day is older than the next answer and does not count any more.
 */
export function useNews(live: Live) {
  const watched = useWatchedKey();
  const [tick, setTick] = useState<Tick | null>(null);
  const [arrived, setArrived] = useState<readonly CommitNews[]>([]);
  useRealtimeEvent((event) => {
    if (event.type !== 'live.tick') return;
    const { clock, commits, odds } = event as unknown as Tick;
    setTick({ clock, commits, odds });
    if (commits.length) setArrived((old) => [...old, ...commits].slice(-ROWS));
  });

  const current = tick && Date.parse(tick.clock) >= Date.parse(live.clock) ? tick : null;
  const now = Date.parse(current?.clock ?? live.clock);
  const oddsOf = (credential: CredentialRow) =>
    current ? (current.odds[credential.key] ?? 0) : credential.logOdds;

  // The order is only made again when the hour changes, so that nothing jumps under the pointer.
  // Starting an attack may change it too: that is what the visitor is waiting for.
  const stamp = [Math.floor(now / HOUR), live.credentials.length, watched].join('|');
  const inOrder = () => ({ stamp, order: orderOfKeys(live.credentials, oddsOf, watched) });
  const [held, setHeld] = useState(inOrder);
  if (held.stamp !== stamp) setHeld(inOrder());

  // What happened before the page was opened is there, but it is not news.
  const [opened] = useState(now);
  return {
    now,
    oddsOf,
    watched,
    order: held.order,
    happened: newest([...live.commits, ...arrived], live.cases),
    isNews: (at: string) => Date.parse(at) > opened,
  };
}
