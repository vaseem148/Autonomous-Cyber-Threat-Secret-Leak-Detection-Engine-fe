import type { Option, Plan } from '@/lib/api/types';

type Costs = Pick<Option, 'downtimeCost' | 'theftCost'>;

const both = (item: Costs) => item.downtimeCost + item.theftCost;

/**
 * The costs as they are printed. They are estimates, so only their first digits are shown, in the
 * same steps as in the sentences of the API, or the page would say two numbers for one thing. The
 * larger part takes what the smaller one leaves of the sum, so that both always add up.
 */
export function printed(item: Costs, sum = both(item)) {
  const step = sum >= 100_000 ? 1_000 : sum >= 1_000 ? 10 : 1;
  const rounded = (value: number) => Math.round(value / step) * step;
  const total = rounded(sum);
  const small = rounded(Math.min(item.theftCost, item.downtimeCost));
  return item.theftCost < item.downtimeCost
    ? { theft: small, downtime: total - small, total }
    : { theft: total - small, downtime: small, total };
}

/** The longest bar of the options. What is not possible is not drawn and does not count. */
export const mostOf = (options: readonly Option[]) =>
  Math.max(0, ...options.filter((option) => option.possible).map(both));

/** Width of the two parts of a bar in percent of `most`. */
export function partsOf(item: Costs, most: number): { downtime: number; theft: number } {
  const percent = (value: number) =>
    most > 0 ? Math.min(100, Math.max(0, (value / most) * 100)) : 0;
  return { downtime: percent(item.downtimeCost), theft: percent(item.theftCost) };
}

/** The hour with the smallest sum. The earliest one wins, because waiting longer gains nothing. */
export function cheapestHour(curve: Plan['curve']): number {
  let best = 0;
  curve.forEach((point, index) => {
    if (both(point) < both(curve[best])) best = index;
  });
  return best;
}
