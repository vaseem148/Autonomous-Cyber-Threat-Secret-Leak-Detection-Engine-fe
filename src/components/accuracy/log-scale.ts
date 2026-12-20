/** Where a value stands between `low` (0) and `high` (1) if every step is ten times the one before. */
export function logShare(value: number, low: number, high: number): number {
  const inside = Math.min(high, Math.max(low, value));
  return Math.log10(inside / low) / Math.log10(high / low);
}

/** The powers of ten around all values: 12,218 and 9.7 million lie between 10,000 and 10 million. */
export function decades(values: readonly number[], least: number): number[] {
  const known = values.filter((value) => value > least);
  const low = Math.floor(Math.log10(known.length ? Math.min(...known) : least) + 1e-9);
  const high = Math.ceil(Math.log10(known.length ? Math.max(...known) : least * 10) - 1e-9);
  const top = Math.max(high, low + 1);
  return Array.from({ length: top - low + 1 }, (_, index) => 10 ** (low + index));
}

export function median(values: readonly number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}
