import { describe, expect, it } from 'vitest';
import { decades, logShare, median } from './log-scale';

describe('a scale of powers of ten', () => {
  it('gives every factor of ten the same length', () => {
    expect(logShare(10, 10, 1000)).toBe(0);
    expect(logShare(100, 10, 1000)).toBeCloseTo(0.5);
    expect(logShare(1000, 10, 1000)).toBe(1);
  });

  it('keeps values outside the axis at its ends', () => {
    expect(logShare(0, 10, 1000)).toBe(0);
    expect(logShare(1e9, 10, 1000)).toBe(1);
  });

  it('puts whole decades around the values', () => {
    expect(decades([12_218, 9_673_281, 0], 1)).toEqual([1e4, 1e5, 1e6, 1e7]);
    expect(decades([100, 1000], 1)).toEqual([100, 1000]);
  });

  it('always has two ends, also without values', () => {
    expect(decades([], 1)).toEqual([1, 10]);
    expect(decades([100], 1)).toEqual([100, 1000]);
  });
});

it('finds the middle of odd, even and empty lists', () => {
  expect(median([3, 1, 2])).toBe(2);
  expect(median([4, 1, 2, 3])).toBe(2.5);
  expect(median([])).toBeNull();
});
