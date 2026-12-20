import { describe, expect, it } from 'vitest';
import type { CaseRow, CredentialRow } from '@/lib/api/types';
import { closedCase, type CommitNews, newest, orderOfKeys } from './news';

const commit = (sha: string, at: string, repository = 'orders-api'): CommitNews => ({
  repository,
  isPublic: false,
  sha,
  author: 'Priya Menon',
  message: 'Quick fix',
  at,
  files: 1,
  leaks: 0,
  lookalikes: 0,
});

const key = (name: string, logOdds: number): CredentialRow => ({
  id: name,
  key: name,
  name,
  rule: 'generic',
  ruleName: { en: 'Key', ar: 'مفتاح' },
  provider: 'Other',
  mask: 'abcd••••wxyz',
  team: null,
  environment: 'production',
  status: 'active',
  logOdds,
  calls: [],
  strangers: [],
  leaked: false,
  caseId: null,
  caseNumber: null,
});

const incident = (id: string, about: string, changes: Partial<CaseRow> = {}): CaseRow => ({
  id,
  number: 408,
  kind: 'stranger',
  severity: 'critical',
  status: 'closed',
  title: { en: `A stranger uses “${about}”`, ar: `غريب يستخدم “${about}”` },
  openedAt: '2026-12-20T10:02:30Z',
  alarmAt: '2026-12-20T10:02:30Z',
  closedAt: '2026-12-20T10:03:30Z',
  mask: 'abcd••••wxyz',
  repository: null,
  isPublic: false,
  logOdds: 4.4,
  valueAtRisk: 1000,
  waitingFor: null,
  decidedBy: 'kashif',
  ...changes,
});

describe('newest', () => {
  it('puts the latest on top and shows nothing twice', () => {
    const commits = [
      commit('c2', '2026-12-20T10:02:00Z'),
      commit('c1', '2026-12-20T10:01:00Z'),
      commit('c2', '2026-12-20T10:02:00Z'),
      commit('c3', '2026-12-20T10:03:00Z'),
    ];
    expect(newest(commits, []).map((row) => row.id)).toEqual([
      'orders-api@c3',
      'orders-api@c2',
      'orders-api@c1',
    ]);
  });

  it('tells the same hash in two repositories apart and keeps only so many', () => {
    const commits = [
      commit('c1', '2026-12-20T10:01:00Z', 'courier-app'),
      commit('c1', '2026-12-20T10:02:00Z', 'orders-api'),
      commit('c0', '2026-12-20T09:00:00Z'),
    ];
    expect(newest(commits, [], 2).map((row) => row.id)).toEqual([
      'orders-api@c1',
      'courier-app@c1',
    ]);
  });

  it('adds cases about strangers, but no leak that its commit tells already', () => {
    const commits = [commit('c3', '2026-12-20T10:03:00Z'), commit('c2', '2026-12-20T10:02:00Z')];
    const cases = [
      incident('quiet leak', 'Emails', { kind: 'leak', alarmAt: null }),
      incident('stranger', 'Card payments'),
    ];
    expect(newest(commits, cases).map((row) => row.id)).toEqual([
      'orders-api@c3',
      'stranger',
      'orders-api@c2',
    ]);
  });
});

describe('orderOfKeys', () => {
  const credentials = [key('Emails', 0), key('Dispatch', 0.02), key('Build robot', 1.2)];

  it('leads with the strongest signs and sorts quiet keys by name', () => {
    const rows = [...credentials, key('Card payments', 4.8)];
    expect(orderOfKeys(rows, (row) => row.logOdds)).toEqual([
      'Card payments',
      'Build robot',
      'Dispatch',
      'Emails',
    ]);
  });

  it('follows the odds it is given, not the ones in the row', () => {
    expect(orderOfKeys(credentials, (row) => (row.key === 'Emails' ? 3 : 0))[0]).toBe('Emails');
  });

  it('shows the key that the visitor watches before all others', () => {
    expect(orderOfKeys(credentials, (row) => row.logOdds, 'Emails')).toEqual([
      'Emails',
      'Build robot',
      'Dispatch',
    ]);
  });
});

describe('closedCase', () => {
  const now = Date.parse('2026-12-20T12:00:00Z');
  const orders = key('Orders database', 0);

  it('finds the case of exactly this key', () => {
    const cases = [
      incident('other', 'Orders database, read only'),
      incident('open', 'Orders database', { status: 'waiting', closedAt: null }),
      incident('mine', 'Orders database'),
    ];
    expect(closedCase(orders, cases, now)?.id).toBe('mine');
  });

  it('forgets it after a day', () => {
    const cases = [incident('mine', 'Orders database')];
    expect(closedCase(orders, cases, now + 24 * 3_600_000)).toBeNull();
  });
});
