'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import type { Case } from '@/lib/api/types';
import { wsKey } from '@/lib/queries';
import { useWorkspace } from '@/lib/workspace';

/**
 * Something that a person does with a case: decide, refuse, note, close. The answer is the whole
 * case, so it is shown at once, and everything that counts cases is read again behind it.
 */
export function useCaseAction<TBody = void>(id: string, name: string) {
  const { workspaceId } = useWorkspace();
  const queryClient = useQueryClient();
  const queryKey = wsKey(workspaceId, 'case', id);
  return useMutation({
    mutationFn: (body: TBody) => api<Case>(`/cases/${id}/${name}`, { method: 'POST', body }),
    onSuccess: async (after) => {
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData(queryKey, after);
      void queryClient.invalidateQueries({ queryKey: wsKey(workspaceId) });
    },
    // A refusal often means that somebody else was faster. Then the page shows what they did.
    onError: () => void queryClient.invalidateQueries({ queryKey }),
  });
}
