'use client';

import { useTranslations } from 'next-intl';
import type { FactItem } from '@/components/facts';
import type { Fact } from '@/lib/api/types';
import { useFormat } from '@/lib/use-format';

/** "2035-10-03T04:53:20Z" */
const MOMENT = /^\d{4}-\d{2}-\d{2}T\d{2}:/;

/**
 * Turns what could be read from a secret into rows for <Facts>. The API sends some values as one
 * of a few English words, and dates as they are stored. Servers and accounts stay as they are.
 */
export function useFactItems(): (facts: readonly Fact[]) => FactItem[] {
  const t = useTranslations('credential.facts');
  const format = useFormat();
  const say = (value: string) => {
    const word = value as Parameters<typeof t>[0];
    if (t.has(word)) return t(word);
    return MOMENT.test(value) ? format.dateYear(value) : value;
  };
  return (facts) => facts.map(({ label, value, tone }) => ({ label, tone, value: say(value) }));
}
