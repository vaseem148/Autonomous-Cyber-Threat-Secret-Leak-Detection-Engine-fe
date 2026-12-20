import type { Opens, Text } from '@/lib/api/types';

/** Something the key opens, with the last step of the way that leads there. */
export interface Place {
  key: string;
  name: Text;
  kind: Opens['nodes'][number]['kind'];
  /** What its loss would cost. */
  value: number;
  /** That a thief with the key gets this far. */
  probability: number;
  /** Null for the key itself, where every way begins. */
  step: { from: string; probability: number; how: Text } | null;
  /** Expected loss here and in everything that lies behind. */
  loss: number;
  next: Place[];
  column: number;
  /** Counted in rows from the top. A place stands in the middle of what it leads to. */
  row: number;
}

export interface OpensLayout {
  root: Place;
  /** Every place without the key itself, from top to bottom, each before what lies behind it. */
  places: Place[];
  columns: number;
  rows: number;
}

/**
 * The API sends a tree: one most likely way to every place. The key stands first, systems that lead
 * further stand in between, one column for each step, and everything at the end of a way shares the
 * last column, where the values can be compared. Every place has a band of rows for itself and what
 * lies behind it, so lines cannot cross and never run through a box. What costs most is on top.
 */
export function layoutOpens({ nodes, edges }: Opens): OpensLayout | null {
  const start = nodes.find((node) => node.kind === 'key') ?? nodes[0];
  if (!start) return null;
  const steps = new Map(edges.map((edge) => [edge.target, edge]));
  let last = 0;

  const grow = (node: Opens['nodes'][number], column: number): Place => {
    last = Math.max(last, column);
    const step = node === start ? undefined : steps.get(node.key);
    const next = nodes
      .filter((other) => other !== start && steps.get(other.key)?.source === node.key)
      .map((other) => grow(other, column + 1))
      .sort((a, b) => b.loss - a.loss);
    return {
      key: node.key,
      name: node.name,
      kind: node.kind,
      value: node.value,
      probability: node.probability,
      step: step ? { from: step.source, probability: step.probability, how: step.how } : null,
      loss: next.reduce((sum, place) => sum + place.loss, node.value * node.probability),
      next,
      column,
      row: 0,
    };
  };
  const root = grow(start, 0);

  const places: Place[] = [];
  let rows = 0;
  const settle = (place: Place) => {
    if (place !== root) places.push(place);
    if (!place.next.length) {
      if (place !== root) place.column = last;
      place.row = rows;
      rows += 1;
      return;
    }
    place.next.forEach(settle);
    place.row = (place.next[0].row + place.next[place.next.length - 1].row) / 2;
  };
  settle(root);
  return { root, places, columns: last + 1, rows };
}

/** The way to a place: what is passed first comes first, the place itself is the end. */
export function wayTo({ places }: OpensLayout, key: string): Place[] {
  const byKey = new Map(places.map((place) => [place.key, place]));
  const way: Place[] = [];
  for (let place = byKey.get(key); place; place = byKey.get(place.step?.from ?? ''))
    way.unshift(place);
  return way;
}

/** Where a thief would do the most damage, counting how likely it is to get there. */
export const worstOf = ({ places }: OpensLayout): Place | undefined =>
  places.reduce<Place | undefined>(
    (worst, place) =>
      worst && worst.value * worst.probability >= place.value * place.probability ? worst : place,
    undefined,
  );
