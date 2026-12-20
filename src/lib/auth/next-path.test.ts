import { describe, expect, it } from 'vitest';
import { nextPath } from './next-path';

describe('nextPath', () => {
  it('returns a path of this site with its filters', () => {
    expect(nextPath('?next=%2Fsecrets%3Fstatus%3Dopen')).toBe('/secrets?status=open');
  });

  it('never leaves the site', () => {
    for (const next of ['https://example.com', '//example.com', '/\\example.com', 'secrets', ''])
      expect(nextPath(`?next=${encodeURIComponent(next)}`), next).toBeNull();
    expect(nextPath('')).toBeNull();
  });
});
