'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api, type Query } from '@/lib/api/client';
import type { CaseKind, CaseList, CaseRow, CaseStatus } from '@/lib/api/types';
import { wsKey } from '@/lib/queries';
import { useWorkspace } from '@/lib/workspace';

export const TABS = ['waiting', 'working', 'open', 'closed', 'all'] as const;
export type Tab = (typeof TABS)[number];
export const KINDS = ['leak', 'stranger', 'decoy'] as const satisfies readonly CaseKind[];

export const PAGE_SIZE = 25;
/** The largest page that the API hands out. */
const WHOLE = 100;

export interface Choice {
  status: Tab;
  kind: CaseKind | null;
  page: number;
}

/**
 * One page of cases. The API cannot be asked for those in progress or those that are open alone.
 * They are few, so all that are not closed are read and picked here.
 */
export function useCases(choice: Choice) {
  const { workspaceId } = useWorkspace();
  return useQuery({
    queryKey: wsKey(workspaceId, 'cases', choice),
    queryFn: ({ signal }) =>
      readCases(choice, (query) =>
        api<CaseList>(`/workspaces/${workspaceId}/cases`, { signal, query }),
      ),
    placeholderData: keepPreviousData,
  });
}

export async function readCases(
  { status, kind, page }: Choice,
  read: (query: Query) => Promise<CaseList>,
): Promise<CaseList> {
  if (status !== 'working' && status !== 'open')
    return read({ status, kind, page, pageSize: PAGE_SIZE });
  const part = (at: number) => read({ status: 'active', kind, page: at, pageSize: WHOLE });
  const first = await part(1);
  const rows: CaseRow[] = [...first.items];
  for (let at = 2; rows.length < first.total; at += 1) {
    const { items } = await part(at);
    if (!items.length) break;
    rows.push(...items);
  }
  const wanted = rows.filter((row) => row.status === (status satisfies CaseStatus));
  return {
    ...first,
    items: wanted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total: wanted.length,
    page,
    pageSize: PAGE_SIZE,
  };
}

const isOneOf = <T extends string>(all: readonly T[], value: string | null): value is T =>
  all.includes(value as T);

/** What the address says. Anything it should not say is ignored. The status may be missing. */
export function choiceIn(params: URLSearchParams): Omit<Choice, 'status'> & { status: Tab | null } {
  const status = params.get('status');
  const kind = params.get('kind');
  const page = Number(params.get('page'));
  return {
    status: isOneOf(TABS, status) ? status : null,
    kind: isOneOf(KINDS, kind) ? kind : null,
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}
