'use client';

import { useCallback, useRef } from 'react';

/**
 * For a row of tabs that is wider than a phone: brings the chosen one into view, at once when the
 * page opens and whenever another one is chosen. Put the ref on the list.
 */
export function useActiveTab() {
  const observer = useRef<MutationObserver | null>(null);
  return useCallback((list: HTMLDivElement | null) => {
    observer.current?.disconnect();
    if (!list) return;
    const show = () => {
      const tab = list.querySelector<HTMLElement>('[data-state="active"]');
      if (!tab) return;
      const [row, box] = [list.getBoundingClientRect(), tab.getBoundingClientRect()];
      // Only the row moves, never the page.
      if (box.left < row.left) list.scrollBy({ left: box.left - row.left });
      else if (box.right > row.right) list.scrollBy({ left: box.right - row.right });
    };
    observer.current = new MutationObserver(show);
    observer.current.observe(list, {
      attributeFilter: ['data-state'],
      subtree: true,
      childList: true,
      characterData: true,
    });
    show();
  }, []);
}
