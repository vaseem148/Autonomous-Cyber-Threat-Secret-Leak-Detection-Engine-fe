import { describe, expect, it } from 'vitest';
import {
  dayAt,
  formatCaseNumber,
  formatCompact,
  formatDate,
  formatDuration,
  formatList,
  formatMoney,
  formatOdds,
  formatProbability,
  formatRelative,
  formatSigned,
  formatTime,
} from './format';

// 08:00 in Dubai on 30 November.
const NOW = Date.parse('2026-11-30T04:00:00Z');
/** Without the invisible marks that keep numbers in order inside Arabic text. */
const visible = (text: string) =>
  text.replace(/[\u200e\u200f\u00a0]/g, (mark) => (mark === '\u00a0' ? ' ' : ''));

describe('odds', () => {
  it('reads log10 the way people say odds, with two digits', () => {
    expect(formatOdds(Math.log10(3388), 'en')).toBe('3,400 to 1');
    expect(formatOdds(Math.log10(3.2), 'en')).toBe('3.2 to 1');
    expect(formatOdds(0, 'en')).toBe('1 to 1');
    expect(formatOdds(-Math.log10(40), 'en')).toBe('1 to 40');
    expect(visible(formatOdds(Math.log10(3388), 'ar'))).toBe('3,400 إلى 1');
  });

  it('writes millions as words and stops counting at a trillion', () => {
    expect(formatOdds(Math.log10(999_900), 'en')).toBe('1 million to 1');
    expect(formatOdds(6.36, 'en')).toBe('2.3 million to 1');
    expect(visible(formatOdds(6.36, 'ar'))).toBe('2.3 مليون إلى 1');
    expect(formatOdds(40, 'en')).toBe('over 1 trillion to 1');
  });
});

describe('probability', () => {
  it('never rounds "almost" to certain', () => {
    expect(formatProbability(0.934, 'en')).toBe('93%');
    expect(formatProbability(0.998, 'en')).toBe('over 99%');
    expect(formatProbability(0.002, 'en')).toBe('under 1%');
    expect(formatProbability(1, 'en')).toBe('100%');
    expect(formatProbability(0, 'en')).toBe('0%');
    expect(visible(formatProbability(0.998, 'ar'))).toMatch(/^أكثر من 99/);
  });
});

describe('durations', () => {
  const minutes = (value: number) => value * 60_000;

  it('shows the two largest units', () => {
    expect(formatDuration(45_000, 'en')).toBe('45 s');
    expect(formatDuration(59_800, 'en')).toBe('1 min');
    expect(formatDuration(minutes(20), 'en')).toBe('20 min');
    expect(formatDuration(minutes(380), 'en')).toBe('6 h 20 min');
    expect(formatDuration(minutes(360), 'en')).toBe('6 h');
    expect(formatDuration(minutes(24 * 60), 'en')).toBe('1 day');
    expect(formatDuration(minutes(76 * 60), 'en')).toBe('3 days 4 h');
    expect(formatDuration(minutes(19.4 * 24 * 60), 'en')).toBe('19 days');
  });

  it('uses the plural forms of Arabic', () => {
    expect(visible(formatDuration(minutes(380), 'ar'))).toBe('6 ساعات و20 دقيقة');
    expect(visible(formatDuration(minutes(50 * 60), 'ar'))).toBe('يومان وساعتان');
  });
});

describe('money and numbers', () => {
  it('writes AED without decimals, and large amounts short', () => {
    expect(visible(formatMoney(803339.55, 'en', 'AED'))).toBe('AED 803,340');
    expect(visible(formatMoney(803339.05, 'en', 'AED', { compact: true }))).toBe('AED 803.3K');
    expect(visible(formatMoney(950, 'en', 'AED', { compact: true }))).toBe('AED 950');
    expect(visible(formatMoney(1234, 'ar', 'AED'))).toMatch(/^1,234 د\.إ\.$/);
  });

  it('writes short amounts the same on the server and in every browser', () => {
    expect(visible(formatMoney(126_000, 'en', 'AED', { compact: true }))).toBe('AED 126K');
    for (const value of [126_000, 1_263_000, -126_000]) {
      for (const signed of [true, false]) {
        const text = formatMoney(value, 'ar', 'AED', { compact: true, signed });
        // One mark at each end and none in the middle, wherever the platform puts them.
        expect(text).toMatch(/^\u200f[^\u200f]+\u200f$/);
        expect(visible(text)).not.toContain('.0');
      }
    }
  });

  it('uses a real minus sign and never writes minus zero', () => {
    expect(formatSigned(-2.44, 'en', 1)).toBe('−2.4');
    expect(formatSigned(2.44, 'en', 1)).toBe('+2.4');
    expect(formatSigned(-0, 'en')).toBe('0');
  });

  it('shortens only large counts', () => {
    expect(formatCompact(9999, 'en')).toBe('9,999');
    expect(formatCompact(13545, 'en')).toBe('13.5K');
  });

  it('numbers cases like files', () => {
    expect(formatCaseNumber(41)).toBe('0041');
    expect(formatCaseNumber(12345)).toBe('12345');
  });
});

describe('dates', () => {
  it('uses the offset of the workspace, not the one of the browser', () => {
    expect(formatTime('2026-11-30T04:00:00Z', 'en')).toMatch(/^8:00/);
    expect(formatTime('2026-11-30T04:00:00Z', 'en', 330)).toMatch(/^9:30/);
    expect(dayAt(Date.parse('2026-11-30T20:30:00Z'))).toBe('2026-12-01');
    expect(dayAt(Date.parse('2026-11-30T20:30:00Z'), 0)).toBe('2026-11-30');
  });

  it('never shifts a plain date across midnight', () => {
    expect(formatDate('2026-11-30', 'en')).toMatch(/30/);
    expect(formatDate('2026-12-01', 'en')).toMatch(/^1 /);
  });

  it('compares plain dates by whole days and moments to the minute', () => {
    expect(formatRelative('2026-11-30', 'en', NOW)).toBe('today');
    expect(formatRelative('2026-11-29', 'en', NOW)).toBe('yesterday');
    expect(formatRelative('2026-11-30', 'ar', NOW)).toBe('اليوم');
    expect(formatRelative('2026-11-30T03:58:00Z', 'en', NOW)).toBe('2 minutes ago');
    expect(formatRelative('2026-11-30T01:00:00Z', 'en', NOW)).toBe('3 hours ago');
  });

  it('uses the Arabic comma in Arabic', () => {
    expect(formatList(['a', 'b'], 'en')).toBe('a, b');
    expect(formatList(['أ', 'ب'], 'ar')).toBe('أ، ب');
  });
});
