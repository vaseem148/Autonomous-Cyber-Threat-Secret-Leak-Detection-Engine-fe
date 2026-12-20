import type { Credential } from '@/lib/api/types';
import { dayAt } from '@/lib/format';

export type EvidencePoint = Credential['evidence'][number];
export type UsagePoint = Credential['usage'][number];

/** The first hour of each calendar day in the company, for the names on an axis of hours. */
export const dayStarts = (points: readonly { hour: string }[], offset: number): number[] =>
  points.flatMap((point, index) => {
    const before = points[index - 1];
    const day = (hour: string) => dayAt(Date.parse(hour), offset);
    return before && day(before.hour) !== day(point.hour) ? [index] : [];
  });

const SIGNS = ['network', 'probing', 'refused', 'volume'] as const;

/**
 * How the four signs add up to the evidence: each one starts where the one before it ended. In
 * logarithms they add up, in odds they multiply.
 */
export function signSteps(point: EvidencePoint) {
  let level = 0;
  return SIGNS.map((sign) => {
    const from = level;
    level += point[sign];
    return { sign, weight: point[sign], from, to: level };
  });
}
