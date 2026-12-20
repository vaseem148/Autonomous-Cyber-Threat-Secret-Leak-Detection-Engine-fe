import { describe, expect, it } from 'vitest';
import { markText } from './mark-text';

/** "a[0:b]c" for a line with one finding; a star behind the number where the finding ends. */
const show = (text: string, places: Parameters<typeof markText>[1]) =>
  markText(text, places).map((line) =>
    line
      .map(({ text: run, found, ends }) =>
        found === null ? run : `[${found}${ends ? '*' : ''}:${run}]`,
      )
      .join(''),
  );

describe('markText', () => {
  it('cuts a line at the found value', () => {
    expect(show('KEY=abcd # note', [{ line: 1, column: 5, length: 4 }])).toEqual([
      'KEY=[0*:abcd] # note',
    ]);
  });

  it('keeps lines without a finding, also empty ones', () => {
    expect(show('one\n\nKEY=abcd', [{ line: 3, column: 5, length: 4 }])).toEqual([
      'one',
      '',
      'KEY=[0*:abcd]',
    ]);
  });

  it('follows a value over several lines', () => {
    expect(show('a = "xx" +\n  "yy"\nend', [{ line: 1, column: 6, length: 10 }])).toEqual([
      'a = "[0:xx" +]',
      '  [0*:"y]y"',
      'end',
    ]);
  });

  it('counts an emoji as one character, like the API', () => {
    expect(show('🔑=abcd', [{ line: 1, column: 3, length: 4 }])).toEqual(['🔑=[0*:abcd]']);
  });

  it('gives overlapping places to the first one and keeps the numbers of the list', () => {
    const places = [
      { line: 1, column: 5, length: 4 },
      { line: 1, column: 1, length: 6 },
      { line: 1, column: 2, length: 2 },
    ];
    expect(show('abcdefghij', places)).toEqual(['[1*:abcdef][0*:gh]ij']);
  });

  it('does not fall over places outside of the text', () => {
    expect(show('abc', [{ line: 9, column: 1, length: 4 }])).toEqual(['abc']);
    expect(show('abc', [{ line: 1, column: 3, length: 40 }])).toEqual(['ab[0*:c]']);
  });
});
