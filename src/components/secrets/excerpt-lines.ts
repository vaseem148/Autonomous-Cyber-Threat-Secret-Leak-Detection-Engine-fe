/** The API sends three lines before the one with the secret and three after it. */
const LINES_BEFORE = 3;

export interface ExcerptLine {
  number: number;
  /** The text in pieces. Every second one is a run of dots: something that was covered. */
  parts: string[];
  /** The secret was found in this line. */
  found: boolean;
}

/** Numbers the lines of an excerpt and cuts them where the API has covered a value with dots. */
export function excerptLines(excerpt: string, line: number): ExcerptLine[] {
  const first = Math.max(1, line - LINES_BEFORE);
  return excerpt
    .replace(/\r?\n$/, '')
    .split(/\r?\n/)
    .map((text, index) => ({
      number: first + index,
      parts: text.split(/(•+)/),
      found: first + index === line,
    }));
}
