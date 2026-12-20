import { describe, expect, it } from 'vitest';
import type { Opens } from '@/lib/api/types';
import { layoutOpens, type OpensLayout, wayTo, worstOf } from './opens-layout';

/** `[from, to, probability of the step, value]`. Probabilities along a way multiply. */
type Door = [string, string, number, number];

function opens(doors: Door[]): Opens {
  const text = (word: string) => ({ en: word, ar: word });
  const reached = new Map([['key', { probability: 1, depth: 0 }]]);
  const nodes: Opens['nodes'] = [
    { key: 'key', name: text('key'), kind: 'key', value: 0, probability: 1, depth: 0 },
  ];
  for (const [from, to, step, value] of doors) {
    const before = reached.get(from) ?? { probability: 0, depth: 0 };
    const here = { probability: before.probability * step, depth: before.depth + 1 };
    reached.set(to, here);
    nodes.push({ key: to, name: text(to), kind: value ? 'data' : 'system', value, ...here });
  }
  return {
    total: nodes.reduce((sum, node) => sum + node.value * node.probability, 0),
    nodes,
    edges: doors.map(([source, target, probability]) => ({
      source,
      target,
      probability,
      how: text(`${source} to ${target}`),
    })),
  };
}

const DEPLOY = opens([
  ['key', 'cloud', 0.9, 650_000],
  ['key', 'cluster', 0.8, 240_000],
  ['cloud', 'photos', 0.9, 120_000],
  ['cloud', 'documents', 0.75, 520_000],
  ['cluster', 'settings', 0.8, 0],
  ['settings', 'messages', 0.7, 90_000],
  ['settings', 'customers', 0.6, 1_400_000],
  ['settings', 'orders', 0.6, 350_000],
  ['settings', 'payments', 0.35, 900_000],
]);
/** Four steps deep, and data that leads back to a system. */
const RELEASE = opens([
  ['key', 'code', 0.6, 380_000],
  ['key', 'releases', 0.35, 600_000],
  ['code', 'deployments', 0.15, 60_000],
  ['deployments', 'settings', 0.45, 0],
  ['settings', 'customers', 0.6, 1_400_000],
  ['settings', 'orders', 0.6, 350_000],
]);

const laidOut = (graph: Opens): OpensLayout => {
  const layout = layoutOpens(graph);
  if (!layout) throw new Error('nothing to lay out');
  return layout;
};
const place = (layout: OpensLayout, key: string) => {
  const found = [layout.root, ...layout.places].find((item) => item.key === key);
  if (!found) throw new Error(`${key} is missing`);
  return found;
};

describe.each([
  ['a key for the cloud', DEPLOY],
  ['a key with a long way', RELEASE],
])('layoutOpens: %s', (_, graph) => {
  const layout = laidOut(graph);
  const all = [layout.root, ...layout.places];

  it('shows every place once', () => {
    expect(all.map((item) => item.key).sort()).toEqual(graph.nodes.map((node) => node.key).sort());
  });

  it('goes one way: every step leads to a later column, every way ends in the last one', () => {
    for (const item of layout.places) {
      expect(item.column).toBeGreaterThan(place(layout, item.step?.from ?? '').column);
      if (!item.next.length) expect(item.column).toBe(layout.columns - 1);
    }
  });

  it('keeps boxes of one column at least a row apart', () => {
    for (const one of all)
      for (const other of all)
        if (one !== other && one.column === other.column)
          expect(Math.abs(one.row - other.row)).toBeGreaterThanOrEqual(1);
  });

  it('never draws a line through a box between its ends', () => {
    for (const item of layout.places) {
      const from = place(layout, item.step?.from ?? '');
      for (const other of all)
        if (other.column > from.column && other.column < item.column)
          expect(Math.abs(other.row - item.row)).toBeGreaterThanOrEqual(1);
    }
  });

  it('adds up to the expected loss that the API names', () => {
    expect(layout.root.loss).toBeCloseTo(graph.total, 6);
  });
});

describe('layoutOpens', () => {
  it('puts what costs most on top, whatever the order of the answer', () => {
    const behind = (graph: Opens) => place(laidOut(graph), 'settings').next.map((item) => item.key);
    expect(behind(DEPLOY)).toEqual(['customers', 'payments', 'orders', 'messages']);
    expect(behind({ ...DEPLOY, nodes: [...DEPLOY.nodes].reverse() })).toEqual(behind(DEPLOY));
  });

  it('copes with a key that opens nothing, and with no answer at all', () => {
    expect(laidOut(opens([]))).toMatchObject({ places: [], columns: 1, rows: 1 });
    expect(layoutOpens({ total: 0, nodes: [], edges: [] })).toBeNull();
  });
});

describe('wayTo', () => {
  it('names every step from the key to the place', () => {
    const way = (key: string) => wayTo(laidOut(RELEASE), key).map((item) => item.key);
    expect(way('customers')).toEqual(['code', 'deployments', 'settings', 'customers']);
    expect(way('releases')).toEqual(['releases']);
    expect(way('key')).toEqual([]);
  });
});

describe('worstOf', () => {
  it('weighs the damage with the chance to get there', () => {
    // 650,000 at 90% is more than 1,400,000 at 38%.
    expect(worstOf(laidOut(DEPLOY))?.key).toBe('cloud');
    expect(worstOf(laidOut(opens([])))).toBeUndefined();
  });
});
