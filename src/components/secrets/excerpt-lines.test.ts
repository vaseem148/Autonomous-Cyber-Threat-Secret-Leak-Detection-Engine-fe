import { describe, expect, it } from 'vitest';
import { excerptLines } from './excerpt-lines';

describe('excerptLines', () => {
  it('numbers the lines so that the secret is on its own line', () => {
    const lines = excerptLines('a: 1\nb: 2\nc: 3\nkey: abcd••••wxyz\nd: 4\n', 12);
    expect(lines.map((line) => line.number)).toEqual([9, 10, 11, 12, 13]);
    expect(lines.filter((line) => line.found)).toEqual([
      { number: 12, parts: ['key: abcd', '••••', 'wxyz'], found: true },
    ]);
  });

  it('starts at the first line when the secret is near the top', () => {
    const lines = excerptLines('x\nkey = ••••\ny', 2);
    expect(lines.map((line) => line.number)).toEqual([1, 2, 3]);
    expect(lines[1].found).toBe(true);
  });

  it('keeps empty lines and covers several values in one line', () => {
    const lines = excerptLines('\n\nab•••• and ••••\r\n', 3);
    expect(lines.map((line) => line.parts)).toEqual([
      [''],
      [''],
      ['ab', '••••', ' and ', '••••', ''],
    ]);
  });
});
