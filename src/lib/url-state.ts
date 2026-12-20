'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback } from 'react';

type Mode = 'push' | 'replace';

/**
 * Reads the query string and updates it in place. `history.pushState` / `replaceState` keep Next.js
 * in sync without a server round trip, so filters and tabs stay instant and can be shared as a link.
 */
export function useUrlState() {
  const params = useSearchParams();
  /** Sets or (with null) removes parameters, and keeps the others. "push" makes Back undo it. */
  const patch = useCallback((changes: Record<string, string | null>, mode: Mode = 'replace') => {
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    const query = next.toString();
    const url = `${window.location.pathname}${query ? `?${query}` : ''}`;
    // A tab reports one click twice, on press and on focus. Back must not need two steps for it.
    if (url === `${window.location.pathname}${window.location.search}`) return;
    if (mode === 'push') window.history.pushState(null, '', url);
    else window.history.replaceState(null, '', url);
  }, []);
  return { params, patch } as const;
}
