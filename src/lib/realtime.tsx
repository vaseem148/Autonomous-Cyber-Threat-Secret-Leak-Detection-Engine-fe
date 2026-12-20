'use client';

import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { api } from './api/client';
import { clockNow, setClock } from './clock';
import { WS_URL } from './config';

export type LiveStatus = 'offline' | 'connecting' | 'live';

/** Server events are flat objects: `{type, ...fields}`. */
export interface RealtimeEvent {
  type: string;
  [key: string]: unknown;
}

type Listener = (event: RealtimeEvent) => void;

interface RealtimeContextValue {
  status: LiveStatus;
  subscribe(listener: Listener): () => void;
}

const RealtimeContext = createContext<RealtimeContextValue>({
  status: 'offline',
  subscribe: () => () => {},
});

/**
 * Names of the workspace queries that an event makes stale; `null` means all of them. A new event
 * needs one line here. Events without a line refresh everything, which is slow but never wrong.
 */
const STALE_AFTER: Record<string, readonly string[] | null> = {
  // Answers of the socket itself.
  hello: [],
  subscribed: [],
  pong: [],
  error: [],
  // The demo clock moved by a few minutes. The live page takes its news out of the event itself, and
  // a new hour refreshes everything, see `onClock`.
  'live.tick': [],
  'demo.running': ['demo'],
  // Somebody used a decoy. The case about it is announced by `case.changed`.
  'decoy.hit': ['decoys'],
  // A case was opened, decided or closed, and with it the state of a key and every count.
  'case.changed': null,
  // A day or a week has passed, or messages were missed.
  'demo.advanced': null,
  resync: null,
};

export const staleAfter = (event: RealtimeEvent): readonly string[] | null =>
  Object.hasOwn(STALE_AFTER, event.type) ? STALE_AFTER[event.type] : null;

/** The demo clock sends a tick every two seconds; reading the same thing that often is enough. */
const CALM_MS = 1_500;
const HOUR = 3_600_000;

/**
 * Turns events into cache invalidations. What was read again a moment ago waits for a timer, so a
 * burst of events cannot cause a storm of requests.
 */
function makeInvalidator(queryClient: QueryClient, workspaceId: string) {
  const ALL = '*';
  const last = new Map<string, number>();
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const run = (name: string) => {
    last.set(name, Date.now());
    const queryKey = name === ALL ? ['ws', workspaceId] : ['ws', workspaceId, name];
    void queryClient.invalidateQueries({ queryKey });
  };
  const refresh = (name: string) => {
    const wait = (last.get(name) ?? 0) + CALM_MS - Date.now();
    if (wait <= 0) run(name);
    else if (!timers.has(name)) {
      timers.set(
        name,
        setTimeout(() => {
          timers.delete(name);
          run(name);
        }, wait),
      );
    }
  };
  return {
    on: (event: RealtimeEvent) => (staleAfter(event) ?? [ALL]).forEach(refresh),
    /** Use of keys and evidence are counted by the hour, so a new hour changes every report. */
    onClock(iso: string) {
      const before = clockNow();
      setClock(iso);
      if (before && Math.floor(before / HOUR) !== Math.floor(clockNow() / HOUR)) refresh(ALL);
    },
    stop: () => timers.forEach((timer) => clearTimeout(timer)),
  };
}

/**
 * One WebSocket per tab, subscribed to the open workspace. It authenticates with a single-use
 * ticket from REST (browsers cannot send an Authorization header on a socket), reconnects with
 * backoff, and turns server events into cache invalidations. After a reconnect everything is
 * refetched once, because events sent while the socket was down are gone.
 */
export function RealtimeProvider({
  workspaceId,
  children,
}: {
  workspaceId: string;
  children: ReactNode;
}) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<LiveStatus>('connecting');
  const listeners = useRef(new Set<Listener>());

  useEffect(() => {
    let closed = false;
    let attempt = 0;
    let connectedBefore = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let socket: WebSocket | null = null;
    const cache = makeInvalidator(queryClient, workspaceId);

    const retry = () => {
      if (closed) return;
      setStatus('offline');
      attempt += 1;
      timer = setTimeout(() => void connect(), Math.min(30_000, 1_000 * 2 ** attempt));
    };

    const connect = async () => {
      setStatus('connecting');
      try {
        const { ticket } = await api<{ ticket: string }>('/ws/ticket', { method: 'POST' });
        if (closed) return;
        socket = new WebSocket(`${WS_URL}/api/ws?ticket=${encodeURIComponent(ticket)}`);
      } catch {
        retry();
        return;
      }
      socket.onmessage = (message: MessageEvent<string>) => {
        if (closed) return;
        const event = JSON.parse(message.data) as RealtimeEvent;
        if (event.type === 'hello')
          socket?.send(JSON.stringify({ type: 'subscribe', workspaceId }));
        if (event.type === 'subscribed') {
          attempt = 0;
          setStatus('live');
          if (connectedBefore) cache.on({ type: 'resync' });
          connectedBefore = true;
        }
        if (event.type === 'live.tick') cache.onClock(String(event.clock));
        cache.on(event);
        listeners.current.forEach((listener) => listener(event));
      };
      socket.onclose = retry;
    };

    void connect();
    return () => {
      closed = true;
      clearTimeout(timer);
      cache.stop();
      const last = socket;
      // Closing a socket that is still connecting is logged as an error, so let it open first.
      if (last?.readyState === WebSocket.CONNECTING) last.onopen = () => last.close();
      else last?.close();
    };
  }, [workspaceId, queryClient]);

  const subscribe = useCallback((listener: Listener) => {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);

  const value = useMemo(() => ({ status, subscribe }), [status, subscribe]);
  return <RealtimeContext value={value}>{children}</RealtimeContext>;
}

export const useRealtime = () => use(RealtimeContext);

/** Runs `listener` for every realtime event while the component is mounted. */
export function useRealtimeEvent(listener: Listener) {
  const { subscribe } = useRealtime();
  const latest = useRef(listener);
  useEffect(() => {
    latest.current = listener;
  });
  useEffect(() => subscribe((event) => latest.current(event)), [subscribe]);
}
