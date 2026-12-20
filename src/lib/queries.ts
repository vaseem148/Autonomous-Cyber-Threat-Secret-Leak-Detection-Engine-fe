'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type Query } from './api/client';
import type { DemoState, Health, Scenario } from './api/types';
import { useWorkspace } from './workspace';

/** Every workspace query starts with this prefix, so realtime events can invalidate precisely. */
export const wsKey = (workspaceId: string, ...rest: unknown[]) => ['ws', workspaceId, ...rest];

interface Options {
  query?: Query;
  enabled?: boolean;
  /** Keep the last answer on screen while another selection loads. */
  keep?: boolean;
}

/**
 * Reads a report of the open workspace: `useWs<Live>('live', '/live')` asks
 * /api/workspaces/{id}/live. The name is what realtime events and mutations refresh, see
 * `STALE_AFTER` in realtime.tsx.
 */
export function useWs<T>(name: string, path: string, options: Options = {}) {
  const { workspaceId } = useWorkspace();
  const { query, enabled, keep = true } = options;
  return useQuery({
    queryKey: wsKey(workspaceId, name, query ?? {}),
    queryFn: ({ signal }) => api<T>(`/workspaces/${workspaceId}${path}`, { signal, query }),
    placeholderData: keep ? keepPreviousData : undefined,
    enabled,
  });
}

/**
 * Reads one thing that has an address of its own: `useOne<Case>('case', '/cases', id)` asks
 * /api/cases/{id}. Refreshed by name like the reports.
 */
export function useOne<T>(name: string, path: string, id: string | null) {
  const { workspaceId } = useWorkspace();
  return useQuery({
    queryKey: wsKey(workspaceId, name, id),
    queryFn: ({ signal }) => api<T>(`${path}/${id}`, { signal }),
    enabled: id !== null,
  });
}

/** A mutation that refreshes the named workspace queries (every one of them by default). */
export function useWsMutation<TInput, TOutput>(
  mutationFn: (input: TInput) => Promise<TOutput>,
  refresh?: readonly string[],
) {
  const { workspaceId } = useWorkspace();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      const keys = refresh
        ? refresh.map((name) => wsKey(workspaceId, name))
        : [['ws', workspaceId]];
      await Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
    },
  });
}

/** The clock of the demo company. Other workspaces run on real time and have none. */
export function useDemoState() {
  const { workspace } = useWorkspace();
  return useWs<DemoState>('demo', '/demo', { enabled: workspace.isSimulated });
}

/** The attacks that a visitor can start on the demo company. They never change. */
export const useScenarios = (enabled: boolean) =>
  useQuery({
    queryKey: ['scenarios'],
    queryFn: ({ signal }) => api<Scenario[]>('/demo/scenarios', { signal }),
    staleTime: Infinity,
    enabled,
  });

/** Service status. Polls while the demo data is still being written after a cold start. */
export const useHealth = () =>
  useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => api<Health>('/health', { signal }),
    refetchInterval: (query) => (query.state.data?.seed.state === 'running' ? 2_000 : false),
  });
