// The API stores UTC (ISO 8601). Everything is shown on the clock of the workspace, with Latin
// digits in both languages, so that numbers line up with logs and exports.

/** Minutes ahead of UTC in the Gulf: the demo company, and every page without a workspace. */
export const GULF_OFFSET = 240;

export const intlLocale = (locale: string) => (locale === 'ar' ? 'ar-AE-u-nu-latn' : 'en-AE');
const isArabic = (locale: string) => locale === 'ar';

const isDay = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);

/**
 * A moment, moved by the offset of the workspace and then written as UTC: that works for every
 * offset in every browser. Calendar days ("2026-11-30") have no time zone and never shift.
 */
const toDate = (value: string, offset: number) =>
  isDay(value) ? new Date(`${value}T12:00:00Z`) : new Date(Date.parse(value) + offset * 60_000);

const formatters = new Map<string, Intl.DateTimeFormat | Intl.NumberFormat>();
function cached<T extends Intl.DateTimeFormat | Intl.NumberFormat>(key: string, make: () => T): T {
  const known = formatters.get(key) as T | undefined;
  if (known) return known;
  const made = make();
  formatters.set(key, made);
  return made;
}

function formatWith(
  value: string,
  locale: string,
  offset: number,
  options: Intl.DateTimeFormatOptions,
): string {
  const formatter = cached(
    `d|${locale}|${JSON.stringify(options)}`,
    () => new Intl.DateTimeFormat(intlLocale(locale), { timeZone: 'UTC', ...options }),
  );
  return formatter.format(toDate(value, offset));
}

export const formatDate = (value: string, locale: string, offset = GULF_OFFSET) =>
  formatWith(value, locale, offset, { day: 'numeric', month: 'short' });

export const formatDateYear = (value: string, locale: string, offset = GULF_OFFSET) =>
  formatWith(value, locale, offset, { day: 'numeric', month: 'short', year: 'numeric' });

export const formatWeekday = (value: string, locale: string, offset = GULF_OFFSET) =>
  formatWith(value, locale, offset, { weekday: 'short', day: 'numeric', month: 'short' });

export const formatTime = (value: string, locale: string, offset = GULF_OFFSET) =>
  formatWith(value, locale, offset, { hour: 'numeric', minute: '2-digit' });

export const formatDateTime = (value: string, locale: string, offset = GULF_OFFSET) =>
  formatWith(value, locale, offset, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

/** The calendar day of the workspace at a moment in time, as "2026-11-30". */
export const dayAt = (time: number, offset = GULF_OFFSET) =>
  new Date(time + offset * 60_000).toISOString().slice(0, 10);

/** "a, b" in English and "a، b" in Arabic, which has its own comma. */
export const formatList = (items: readonly string[], locale: string) =>
  items.join(isArabic(locale) ? '، ' : ', ');

/** A real minus sign instead of a hyphen. Arabic output keeps the mark that holds it in place. */
const withMinus = (text: string) => text.replace(/-/g, '−');

function number(value: number, locale: string, options: Intl.NumberFormatOptions): string {
  const formatter = cached(
    `n|${locale}|${JSON.stringify(options)}`,
    () => new Intl.NumberFormat(intlLocale(locale), options),
  );
  // "−0" says nothing that "0" does not.
  return withMinus(formatter.format(Object.is(value, -0) ? 0 : value));
}

export const formatNumber = (value: number, locale: string, digits = 0) =>
  number(value, locale, { maximumFractionDigits: digits });

/** 13,545 -> "13.5K" / "13.5 ألف". Small numbers stay exact. */
export const formatCompact = (value: number, locale: string, digits = 1) =>
  Math.abs(value) < 10_000
    ? formatNumber(value, locale)
    : number(value, locale, { notation: 'compact', maximumFractionDigits: digits });

/** "+2.4", "−0.3": the weight of a reason. */
export const formatSigned = (value: number, locale: string, digits = 0) =>
  number(value, locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    signDisplay: 'exceptZero',
  });

/** 0.1136 -> "11%", or "11.4%" with one decimal. For shares and rates. */
export const formatPercent = (value: number, locale: string, digits = 0) =>
  number(value, locale, {
    style: 'percent',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

/**
 * A probability in percent. Rounding never turns "almost" into certainty: 0.998 is "over 99%" and
 * 0.004 is "under 1%".
 */
export function formatProbability(value: number, locale: string): string {
  const arabic = isArabic(locale);
  if (value < 1 && value >= 0.995)
    return `${arabic ? 'أكثر من' : 'over'} ${formatPercent(0.99, locale)}`;
  if (value > 0 && value < 0.005)
    return `${arabic ? 'أقل من' : 'under'} ${formatPercent(0.01, locale)}`;
  return formatPercent(value, locale);
}

/** Above a trillion to one nobody reads the number any more. */
const MOST_ODDS = 12;

/**
 * Odds as people say them: "3,400 to 1", "1 to 40". Takes log10 of the odds, which is how the API
 * sends evidence (logOdds), and keeps two digits, because more would pretend to know more.
 */
export function formatOdds(logOdds: number, locale: string): string {
  const arabic = isArabic(locale);
  const size = Math.abs(logOdds);
  const odds = 10 ** Math.min(size, MOST_ODDS);
  const amount = number(odds, locale, {
    maximumSignificantDigits: 2,
    ...(odds >= 999_500 ? { notation: 'compact', compactDisplay: 'long' } : {}),
  });
  const many = size > MOST_ODDS ? `${arabic ? 'أكثر من' : 'over'} ${amount}` : amount;
  const to = arabic ? 'إلى' : 'to';
  return logOdds < 0 && amount !== '1' ? `1 ${to} ${many}` : `${many} ${to} 1`;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** English abbreviates hours and minutes. Arabic writes them out, with its own plural forms. */
const SHORT = {
  day: ['day', 'days'],
  hour: ['h', 'h'],
  minute: ['min', 'min'],
  second: ['s', 's'],
};

/**
 * A length of time in milliseconds with its two largest units: "6 h 20 min", "3 days 4 h",
 * "19 days". The second unit is left out when it is zero, and from two weeks on.
 */
export function formatDuration(ms: number, locale: string): string {
  const unit = (value: number, name: keyof typeof SHORT) =>
    isArabic(locale)
      ? number(value, locale, { style: 'unit', unit: name, unitDisplay: 'long' })
      : `${formatNumber(value, locale)} ${SHORT[name][value === 1 ? 0 : 1]}`;
  const join = (parts: (string | false)[]) =>
    parts.filter(Boolean).join(isArabic(locale) ? ' و' : ' ');

  const length = Math.max(0, ms);
  if (length < MINUTE - 500) return unit(Math.round(length / 1000), 'second');
  const minutes = Math.round(length / MINUTE);
  if (minutes < 60) return unit(minutes, 'minute');
  if (minutes < 24 * 60)
    return join([
      unit(Math.floor(minutes / 60), 'hour'),
      minutes % 60 > 0 && unit(minutes % 60, 'minute'),
    ]);
  const hours = Math.round(length / HOUR);
  if (hours < 14 * 24)
    return join([unit(Math.floor(hours / 24), 'day'), hours % 24 > 0 && unit(hours % 24, 'hour')]);
  return unit(Math.round(length / DAY), 'day');
}

export interface MoneyOptions {
  /** Short form for large amounts: "AED 803K". */
  compact?: boolean;
  /** Show a plus sign for gains. */
  signed?: boolean;
}

/** Amounts here are expected costs, so cents would only pretend to be exact. */
export function formatMoney(
  value: number,
  locale: string,
  currency: string,
  { compact = false, signed = false }: MoneyOptions = {},
): string {
  const text = number(value, locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    ...(compact && Math.abs(value) >= 10_000
      ? { notation: 'compact', maximumFractionDigits: 1 }
      : { maximumFractionDigits: 0 }),
    ...(signed ? { signDisplay: 'exceptZero' } : {}),
  });
  // Arabic amounts carry invisible marks that keep the currency behind the number. Node and the
  // browsers put them in different places, and the server must write what the browser writes.
  return isArabic(locale) ? `\u200f${text.replace(/\u200f(?!$)/g, '')}` : text;
}

const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * DAY],
  ['month', 30 * DAY],
  ['week', 7 * DAY],
  ['day', DAY],
  ['hour', HOUR],
  ['minute', MINUTE],
];

/**
 * "3 days ago", measured from the clock of the workspace rather than the wall clock: the demo runs
 * faster than real time. A value without a time is compared by whole days, so today reads "today".
 */
export function formatRelative(
  value: string,
  locale: string,
  now: number,
  offset = GULF_OFFSET,
): string {
  const day = isDay(value);
  const from = day ? Date.parse(dayAt(now, offset)) : now;
  const apart = Date.parse(value) - from;
  const relative = new Intl.RelativeTimeFormat(intlLocale(locale), { numeric: 'auto' });
  for (const [unit, size] of STEPS) {
    if (Math.abs(apart) >= size) return relative.format(Math.round(apart / size), unit);
  }
  return relative.format(0, day ? 'day' : 'second');
}

/** Cases are numbered like files: 41 -> "0041". */
export const formatCaseNumber = (value: number) => String(value).padStart(4, '0');

/** Two initials for an avatar ("Noura Al Mansoori" -> "NM"). */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (
    (parts[0]?.[0] ?? '') + (parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : '')
  ).toUpperCase();
}
