import { describe, expect, it } from 'vitest';
import { dayStarts, signSteps } from './hours';

const hours = (first: string, count: number) =>
  Array.from({ length: count }, (_, index) => ({
    hour: new Date(Date.parse(first) + index * 3_600_000).toISOString(),
  }));

describe('dayStarts', () => {
  it('finds midnight on the clock of the company', () => {
    // 20:00 in London is midnight in Dubai.
    expect(dayStarts(hours('2026-12-13T11:00:00Z', 48), 240)).toEqual([9, 33]);
    expect(dayStarts(hours('2026-12-13T11:00:00Z', 48), 0)).toEqual([13, 37]);
  });

  it('works where the clock is half an hour off', () => {
    expect(dayStarts(hours('2026-12-13T11:00:00Z', 24), 330)).toEqual([8]);
  });

  it('names no day that has not begun in the chart', () => {
    expect(dayStarts(hours('2026-12-13T11:00:00Z', 3), 240)).toEqual([]);
    expect(dayStarts([], 240)).toEqual([]);
  });
});

describe('signSteps', () => {
  const point = {
    hour: '',
    logOdds: 3.8,
    network: 4.6,
    probing: -0.3,
    refused: -0.3,
    volume: -0.2,
  };

  it('stacks the signs, so that the last one ends at the evidence', () => {
    const steps = signSteps(point);
    expect(steps.map((step) => step.sign)).toEqual(['network', 'probing', 'refused', 'volume']);
    expect(steps[0].from).toBe(0);
    steps.slice(1).forEach((step, index) => expect(step.from).toBe(steps[index].to));
    expect(steps[3].to).toBeCloseTo(point.logOdds, 6);
  });
});
