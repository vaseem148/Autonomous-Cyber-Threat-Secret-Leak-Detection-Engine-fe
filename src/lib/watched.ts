'use client';

import { useSyncExternalStore } from 'react';

// The key that a visitor has just set a thief on, by its name. The wall of keys shows it first, so
// that its line can be watched. Forgotten when the page is closed.
let name: string | null = null;
const listeners = new Set<() => void>();

export function watchKey(next: string): void {
  name = next;
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useWatchedKey = (): string | null =>
  useSyncExternalStore(
    subscribe,
    () => name,
    () => null,
  );
