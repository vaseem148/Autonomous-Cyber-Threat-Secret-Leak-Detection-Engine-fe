'use client';

import { useSyncExternalStore } from 'react';

// The clock of the workspace. In the demo it runs 120 times faster than real time and moves with
// every live.tick, so it is kept outside React state: only what shows a time renders again.
let now = 0;
const listeners = new Set<() => void>();

export const clockNow = () => now;

export function setClock(iso: string): void {
  const next = Date.parse(iso);
  if (Number.isNaN(next) || next === now) return;
  now = next;
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The current time of the workspace in milliseconds. 0 until it is known. */
export const useClock = (): number => useSyncExternalStore(subscribe, clockNow, () => 0);

/**
 * A text that depends on the time, such as "3 hours ago". The component renders again only when the
 * text changes, not with every step of the clock. Empty until the time is known.
 */
export const useClockText = (write: (now: number) => string): string =>
  useSyncExternalStore(
    subscribe,
    () => (now ? write(now) : ''),
    () => '',
  );
