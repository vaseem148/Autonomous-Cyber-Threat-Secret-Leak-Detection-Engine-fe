import { cleanup, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import type { SeverityLevel } from '@/lib/api/types';
import { setClock } from '@/lib/clock';
import ar from '../../messages/ar.json';
import en from '../../messages/en.json';
import { Ago } from './ago';
import { CaseNumber } from './case-number';
import { Facts } from './facts';
import { Mark } from './mark';
import { Reasons } from './reasons';
import { Redacted, splitMask } from './redacted';
import { Severity } from './severity';
import { Stamp } from './stamp';

function show(children: ReactNode, locale: 'en' | 'ar' = 'en') {
  return render(
    <NextIntlClientProvider
      locale={locale}
      messages={(locale === 'ar' ? ar : en) as typeof en}
      timeZone="Asia/Dubai"
    >
      {children}
    </NextIntlClientProvider>,
  ).container;
}

afterEach(cleanup);

describe('splitMask', () => {
  it('cuts the mask at its dots', () => {
    expect(splitMask('ghp_••••3kQ9')).toEqual(['ghp_', '3kQ9']);
    expect(splitMask('AKIA••••')).toEqual(['AKIA', '']);
    expect(splitMask('ab••••')).toEqual(['ab', '']);
    expect(splitMask('••••')).toEqual(['', '']);
  });

  it('shows nothing of a text that is not a mask', () => {
    expect(splitMask('not-a-mask-at-all')).toEqual(['', '']);
    expect(splitMask('a••••b••••c')).toEqual(['', '']);
    expect(splitMask('')).toEqual(['', '']);
  });
});

describe('Redacted', () => {
  it('draws a bar instead of dots and says that something is hidden', () => {
    const box = show(<Redacted mask="ghp_••••3kQ9" />);
    const [seen, heard] = [...box.querySelectorAll('[data-redacted] > span')];
    expect(seen.getAttribute('aria-hidden')).toBe('true');
    expect(seen.textContent).toBe('ghp_3kQ9');
    expect(seen.querySelector('.bg-bar')).not.toBeNull();
    expect(heard.textContent).toBe('ghp, hidden, 3kQ9');
  });

  it('speaks Arabic, and stays left to right there', () => {
    const box = show(<Redacted mask="AKIA••••" />, 'ar');
    expect(box.querySelector('.sr-only')?.textContent).toBe('AKIA، مخفي');
    expect(box.querySelector('[data-redacted]')?.getAttribute('dir')).toBe('ltr');
  });

  it('slides the bar over a secret that was just found', () => {
    expect(show(<Redacted mask="ghp_••••3kQ9" />).querySelector('[data-fresh]')).toBeNull();
    cleanup();
    const fresh = show(<Redacted mask="ghp_••••3kQ9" fresh />).querySelector('[data-fresh]');
    expect(fresh?.className).toContain('animate-cover');
  });
});

describe('Stamp, Mark and CaseNumber', () => {
  it('carries its tone and passes attributes on', () => {
    show(
      <Stamp tone="alarm" title="why">
        Stranger
      </Stamp>,
    );
    expect(screen.getByText('Stranger').dataset.tone).toBe('alarm');
    expect(screen.getByTitle('why')).toBeTruthy();
  });

  it('marks with the element that means it', () => {
    show(<Mark>3,400 to 1</Mark>);
    expect(screen.getByText('3,400 to 1').tagName).toBe('MARK');
  });

  it('numbers cases like files', () => {
    expect(show(<CaseNumber value={41} />).textContent).toBe('No. 0041');
    cleanup();
    expect(show(<CaseNumber value={12041} />, 'ar').textContent).toBe('رقم 12041');
  });
});

describe('Severity', () => {
  it.each([
    ['low', 1, 'Low'],
    ['medium', 2, 'Medium'],
    ['high', 3, 'High'],
    ['critical', 4, 'Critical'],
  ] as const)('%s has %i full blocks and its word', (level: SeverityLevel, blocks, word) => {
    const box = show(<Severity level={level} />);
    expect(box.querySelectorAll('.bg-current')).toHaveLength(blocks);
    expect(box.textContent).toBe(word);
  });
});

describe('Reasons', () => {
  const items = [
    { text: { en: 'Its checksum is right', ar: 'مجموع التحقق صحيح' }, weight: 4 },
    { text: { en: 'The file is an example', ar: 'الملف مثال' }, weight: -1 },
  ];

  it('points each bar to its side, as long as its weight', () => {
    show(<Reasons label="Why" items={items} />);
    const [pro, contra] = within(screen.getByRole('list', { name: 'Why' })).getAllByRole(
      'listitem',
    );
    const bar = (row: HTMLElement) => row.querySelector<HTMLElement>('[style]');
    expect(pro.dataset.reason).toBe('for');
    expect(pro.textContent).toBe('Its checksum is right: Speaks for+4.0');
    expect(bar(pro)?.style.width).toBe('50%');
    expect(bar(pro)?.className).toContain('start-1/2');
    expect(contra.dataset.reason).toBe('against');
    expect(contra.textContent).toBe('The file is an example: Speaks against−1.0');
    expect(bar(contra)?.style.width).toBe('12.5%');
    expect(bar(contra)?.className).toContain('end-1/2');
  });

  it('keeps weak reasons short and takes other words for the two sides', () => {
    show(
      <Reasons
        label="Why"
        items={[{ text: 'New network', weight: 0.5 }]}
        forLabel="Speaks for a stranger"
        tone="alarm"
      />,
    );
    const row = screen.getByRole('listitem');
    expect(row.textContent).toContain('New network: Speaks for a stranger');
    expect(row.querySelector<HTMLElement>('[style]')?.style.width).toBe('12.5%');
  });
});

describe('Facts', () => {
  it('pairs names with values and gives good and bad ones a sign', () => {
    const box = show(
      <Facts
        items={[
          { label: { en: 'Checksum', ar: 'مجموع التحقق' }, value: 'valid', tone: 'bad' },
          { label: 'Provider', value: 'GitHub' },
        ]}
      />,
    );
    expect([...box.querySelectorAll('dt')].map((name) => name.textContent)).toEqual([
      'Checksum',
      'Provider',
    ]);
    const [checksum, provider] = [...box.querySelectorAll('dd')];
    expect(checksum.querySelector('svg')).not.toBeNull();
    expect(provider.querySelector('svg')).toBeNull();
  });
});

describe('Ago', () => {
  it('measures from the clock of the workspace and shows the exact time before that is known', () => {
    show(<Ago at="2026-11-30T08:00:00Z" />);
    expect(screen.getByRole('time').textContent).toMatch(/30 Nov 2026/);
    cleanup();
    setClock('2026-11-30T11:00:00Z');
    show(<Ago at="2026-11-30T08:00:00Z" />);
    expect(screen.getByRole('time').textContent).toBe('3 hours ago');
  });

  it('never puts what has happened into the future when the data are newer than the clock', () => {
    setClock('2026-11-30T07:56:00Z');
    show(<Ago at="2026-11-30T08:00:00Z" />);
    expect(screen.getByRole('time').textContent).toBe('now');
  });
});
