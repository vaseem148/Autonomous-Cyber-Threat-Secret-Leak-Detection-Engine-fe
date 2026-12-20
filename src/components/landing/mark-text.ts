/** Where something was found: line and column count from 1, all in whole characters. */
export interface Place {
  line: number;
  column: number;
  length: number;
}

/** A run of text. `found` is the index of the finding it belongs to, or null. */
export interface Piece {
  text: string;
  found: number | null;
  /** The last piece of this finding: its number goes behind it. */
  ends: boolean;
}

/**
 * Cuts a text into lines, and every line into what was found and what lies between. A value can go
 * over several lines (a private key, a string that was joined). Where two findings overlap, the one
 * that starts first keeps the place.
 */
export function markText(text: string, places: readonly Place[]): Piece[][] {
  // The API counts characters. JavaScript counts an emoji as two, so the text is split properly.
  const lines = text.split('\n').map((line) => Array.from(line));
  const starts: number[] = [];
  let length = 0;
  for (const line of lines) {
    starts.push(length);
    length += line.length + 1;
  }

  const spans: { from: number; to: number; found: number }[] = [];
  const sorted = places
    .map((place, found) => {
      const from = (starts[place.line - 1] ?? length) + place.column - 1;
      return { from, to: Math.min(from + place.length, length - 1), found };
    })
    .sort((a, b) => a.from - b.from || b.to - a.to);
  let free = 0;
  for (const { from, to, found } of sorted) {
    const start = Math.max(from, free);
    if (start >= to) continue;
    spans.push({ from: start, to, found });
    free = to;
  }

  return lines.map((line, number) => {
    const start = starts[number];
    const end = start + line.length;
    const pieces: Piece[] = [];
    let at = start;
    const add = (to: number, found: number | null, ends = false) => {
      if (to <= at) return;
      pieces.push({ text: line.slice(at - start, to - start).join(''), found, ends });
      at = to;
    };
    for (const span of spans) {
      if (span.to <= start || span.from >= end) continue;
      // Where a value goes on in the next line, the indentation is not a part of it.
      const indent = span.from < start ? line.findIndex((letter) => letter.trim() !== '') : 0;
      add(Math.max(start + Math.max(indent, 0), span.from), null);
      // A value that ends with the line break ends with this line.
      add(Math.min(end, span.to), span.found, span.to <= end + 1);
    }
    add(end, null);
    return pieces;
  });
}
