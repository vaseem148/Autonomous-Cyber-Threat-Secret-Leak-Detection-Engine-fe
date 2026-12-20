'use client';

import { useLocale } from 'next-intl';
import { useMemo } from 'react';
import * as text from './format';
import { useOptionalWorkspace } from './workspace';

/** The currency of the demo company, used where no workspace is open: the public pages. */
const DEMO_CURRENCY = 'AED';

type Known<T> = T | null | undefined;

/** Formatters bound to the language of the page, and to the currency and clock of the workspace. */
export function makeFormat(locale: string, currency: string, offset: number = text.GULF_OFFSET) {
  const dash = (value: Known<number>, format: (known: number) => string) =>
    value === null || value === undefined || Number.isNaN(value) ? '–' : format(value);
  return {
    locale,
    currency,
    /** "AED 12,400" */
    money: (value: Known<number>, options?: text.MoneyOptions) =>
      dash(value, (known) => text.formatMoney(known, locale, currency, options)),
    /** "AED 1.3M" */
    moneyShort: (value: Known<number>) =>
      dash(value, (known) => text.formatMoney(known, locale, currency, { compact: true })),
    number: (value: Known<number>, digits?: number) =>
      dash(value, (known) => text.formatNumber(known, locale, digits)),
    /** For axes, where the unit is in the title. */
    compact: (value: Known<number>) => dash(value, (known) => text.formatCompact(known, locale)),
    signed: (value: Known<number>, digits?: number) =>
      dash(value, (known) => text.formatSigned(known, locale, digits)),
    percent: (value: Known<number>, digits?: number) =>
      dash(value, (known) => text.formatPercent(known, locale, digits)),
    /** "93%", "over 99%" */
    probability: (value: Known<number>) =>
      dash(value, (known) => text.formatProbability(known, locale)),
    /** "3,400 to 1", from log10 of the odds as the API sends it. */
    odds: (logOdds: Known<number>) => dash(logOdds, (known) => text.formatOdds(known, locale)),
    /** "6 h 20 min", from milliseconds. */
    duration: (ms: Known<number>) => dash(ms, (known) => text.formatDuration(known, locale)),
    /** The same from hours, which is how the API sends most lengths of time. */
    hours: (hours: Known<number>) =>
      dash(hours, (known) => text.formatDuration(known * 3_600_000, locale)),
    date: (value: string) => text.formatDate(value, locale, offset),
    dateYear: (value: string) => text.formatDateYear(value, locale, offset),
    weekday: (value: string) => text.formatWeekday(value, locale, offset),
    time: (value: string) => text.formatTime(value, locale, offset),
    dateTime: (value: string) => text.formatDateTime(value, locale, offset),
    /** "3 hours ago". In a page use <Ago>, which keeps up with the clock by itself. */
    relative: (value: string, now: number) => text.formatRelative(value, locale, now, offset),
    list: (items: readonly string[]) => text.formatList(items, locale),
  };
}

export type Format = ReturnType<typeof makeFormat>;

export function useFormat(): Format {
  const locale = useLocale();
  const workspace = useOptionalWorkspace()?.workspace;
  const currency = workspace?.currency ?? DEMO_CURRENCY;
  const offset = workspace?.utcOffsetMinutes ?? text.GULF_OFFSET;
  return useMemo(() => makeFormat(locale, currency, offset), [locale, currency, offset]);
}
