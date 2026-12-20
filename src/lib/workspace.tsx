'use client';

import { useQuery } from '@tanstack/react-query';
import { createContext, type ReactNode, use, useEffect, useMemo } from 'react';
import { ErrorState } from '@/components/states';
import { api } from './api/client';
import type { Role, Workspace } from './api/types';
import { useMe } from './auth/auth-provider';
import { setClock } from './clock';
import { store, useStored } from './stored';

interface WorkspaceContextValue {
  workspaceId: string;
  workspace: Workspace;
  role: Role;
  /** Owners and analysts handle cases and decoys; viewers only read. */
  canEdit: boolean;
  /** Only the owner sees keys and changes members, the policy and the webhook. */
  isOwner: boolean;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

const STORAGE_KEY = 'kashif.workspace';

/** Switches the whole app to another workspace the user belongs to. */
export const selectWorkspace = (id: string) => store(STORAGE_KEY, id);

/** Loads the workspace, which every page needs, before rendering any of them. */
export function WorkspaceProvider({
  children,
  fallback,
}: {
  children: ReactNode;
  fallback: ReactNode;
}) {
  const me = useMe();
  const stored = useStored(STORAGE_KEY);
  const memberships = me.data?.workspaces;
  const id = (memberships?.find((m) => m.workspaceId === stored) ?? memberships?.[0])?.workspaceId;

  const workspace = useQuery({
    queryKey: ['ws', id, 'workspace'],
    queryFn: () => api<Workspace>(`/workspaces/${id}`),
    enabled: Boolean(id),
  });

  const clockAt = workspace.data?.clockAt;
  useEffect(() => {
    if (clockAt) setClock(clockAt);
  }, [clockAt]);

  const value = useMemo<WorkspaceContextValue | null>(() => {
    if (!id || !workspace.data) return null;
    const { role } = workspace.data;
    return {
      workspaceId: id,
      workspace: workspace.data,
      role,
      canEdit: role !== 'viewer',
      isOwner: role === 'owner',
    };
  }, [id, workspace.data]);

  const failed = [me, workspace].filter((query) => query.isError);
  if (!value && failed.length) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20">
        <ErrorState
          error={failed[0].error}
          onRetry={() => failed.forEach((query) => void query.refetch())}
        />
      </div>
    );
  }
  if (!value) return <>{fallback}</>;
  return <WorkspaceContext value={value}>{children}</WorkspaceContext>;
}

export function useWorkspace(): WorkspaceContextValue {
  const context = use(WorkspaceContext);
  if (!context) throw new Error('useWorkspace must be used inside <WorkspaceProvider>');
  return context;
}

/** Null on the public pages, which belong to no workspace. */
export const useOptionalWorkspace = () => use(WorkspaceContext);
