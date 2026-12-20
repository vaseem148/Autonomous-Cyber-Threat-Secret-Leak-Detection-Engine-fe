import { describe, expect, it } from 'vitest';
import { staleAfter } from './realtime';

describe('staleAfter', () => {
  it('reads nothing again while the clock runs, because its ticks bring the news themselves', () => {
    expect(staleAfter({ type: 'live.tick', clock: '2026-12-21T05:55:51Z' })).toEqual([]);
  });

  it('reads everything again when a case changed, time was skipped or the event is unknown', () => {
    for (const type of ['case.changed', 'demo.advanced', 'resync', 'something.new', 'constructor'])
      expect(staleAfter({ type }), type).toBeNull();
  });

  it('ignores answers of the socket that carry no data', () => {
    for (const type of ['hello', 'subscribed', 'pong', 'error'])
      expect(staleAfter({ type }), type).toEqual([]);
  });
});
