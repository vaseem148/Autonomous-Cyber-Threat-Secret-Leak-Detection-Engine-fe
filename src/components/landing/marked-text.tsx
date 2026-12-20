import type { Finding } from '@/lib/api/types';
import { cn } from '@/lib/utils';
import { Chip } from './chip';
import { markText } from './mark-text';

/** Everything found is yellow for this long, then one bar after the other slides. */
const FIRST_MS = 450;
const NEXT_MS = 130;

/**
 * The scanned text with a black bar over every secret. Look-alikes stay readable and are only
 * underlined. Lines are numbered, and so is everything that was found.
 */
export function MarkedText({
  text,
  findings,
  chosen = null,
  onChoose,
}: {
  text: string;
  findings: readonly Finding[];
  chosen?: number | null;
  onChoose?: (index: number) => void;
}) {
  return (
    <ol dir="ltr" className="py-2.5 font-mono text-xs leading-5 sm:text-[0.8125rem] sm:leading-6">
      {markText(text, findings).map((pieces, line) => (
        <li key={line} className="grid grid-cols-[2.75rem_minmax(0,1fr)]">
          <span className="pe-3 text-end text-muted-foreground tabular select-none" aria-hidden>
            {line + 1}
          </span>
          <span className="min-w-0 pe-4 raw-text">
            {pieces.map((piece, at) => {
              if (piece.found === null) return <span key={at}>{piece.text}</span>;
              const { found } = piece;
              const { verdict } = findings[found];
              return (
                <span key={at} className="cursor-pointer" onClick={() => onChoose?.(found)}>
                  <span
                    data-found={found + 1}
                    data-verdict={verdict}
                    className={cn(
                      verdict === 'ignored'
                        ? 'border-b border-dashed border-safe bg-safe-soft box-decoration-clone'
                        : 'redacted',
                    )}
                    style={{ animationDelay: `${FIRST_MS + found * NEXT_MS}ms` }}
                  >
                    {piece.text}
                  </span>
                  {piece.ends ? (
                    <Chip
                      number={found + 1}
                      tone={verdict}
                      chosen={chosen === found}
                      className="mx-1 align-[-0.2em]"
                    />
                  ) : null}
                </span>
              );
            })}
          </span>
        </li>
      ))}
    </ol>
  );
}
