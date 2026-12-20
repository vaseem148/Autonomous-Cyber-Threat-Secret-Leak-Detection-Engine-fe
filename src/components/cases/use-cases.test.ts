import { describe, expect, it, vi } from 'vitest';
import type { Query } from '@/lib/api/client';
import type { CaseList, CaseRow, CaseStatus } from '@/lib/api/types';
import { choiceIn, PAGE_SIZE, readCases } from './use-cases';

const counts = { open: 0, waiting: 0, working: 0, closed: 0 };

/** Answers like the API: pages of everything that is not closed, newest first. */
function activeCases(rows: CaseRow[]) {
  return vi.fn(async ({ page, pageSize }: Query): Promise<CaseList> => {
    const [at, size] = [Number(page), Number(pageSize)];
    return {
      items: rows.slice((at - 1) * size, at * size),
      total: rows.length,
      page: at,
      pageSize: size,
      counts,
    };
  });
}

const row = (number: number, status: CaseStatus) => ({ number, status }) as CaseRow;

describe('readCases', () => {
  it('asks the API where it has a filter', async () => {
    const read = activeCases([row(1, 'waiting')]);
    await readCases({ status: 'waiting', kind: 'leak', page: 2 }, read);
    expect(read.mock.calls).toEqual([
      [{ status: 'waiting', kind: 'leak', page: 2, pageSize: PAGE_SIZE }],
    ]);
  });

  it('picks cases in progress from all pages that are not closed, and pages them itself', async () => {
    const rows = Array.from({ length: 130 }, (_, i) => row(i, i % 2 ? 'working' : 'waiting'));
    const read = activeCases(rows);
    const list = await readCases({ status: 'working', kind: null, page: 3 }, read);
    expect(read).toHaveBeenCalledTimes(2);
    expect(list.total).toBe(65);
    expect(list.items.map((item) => item.number)).toEqual(
      rows
        .filter((item) => item.status === 'working')
        .slice(50)
        .map((item) => item.number),
    );
  });

  it('stops when the API says more than it hands out', async () => {
    const read = vi.fn(async () => ({ items: [], total: 9, page: 1, pageSize: 100, counts }));
    const list = await readCases({ status: 'open', kind: null, page: 1 }, read);
    expect(list.items).toEqual([]);
    expect(read).toHaveBeenCalledTimes(2);
  });
});

describe('choiceIn', () => {
  const from = (query: string) => choiceIn(new URLSearchParams(query));
  it('reads the address and ignores what makes no sense', () => {
    expect(from('status=closed&kind=decoy&page=4')).toEqual({
      status: 'closed',
      kind: 'decoy',
      page: 4,
    });
    expect(from('status=lost&kind=cat&page=-2')).toEqual({ status: null, kind: null, page: 1 });
    expect(from('')).toEqual({ status: null, kind: null, page: 1 });
  });
});
