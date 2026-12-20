'use client';

import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { Mark } from '@/components/mark';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import type { Opens } from '@/lib/api/types';
import { useWidth } from '@/lib/hooks/use-width';
import { useText } from '@/lib/text';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';
import { layoutOpens, type OpensLayout, type Place, wayTo, worstOf } from './opens-layout';

/** Below this width, and wherever the boxes would get too narrow, the ways are a nested list. */
const LIST_BELOW = 640;
const ROW = 84;
const BOX = { least: 148, most: 224 };
const GAP = { least: 78, most: 176 };
/** How far a line runs from a box before it turns to its row. */
const TURN = 18;

/** Sizes in pixels, or null when the graph does not fit. */
function measure(width: number, columns: number) {
  const gaps = columns - 1;
  const box = Math.min(BOX.most, Math.floor((width - gaps * GAP.least) / columns));
  if (width < LIST_BELOW || box < BOX.least) return null;
  const gap = gaps ? Math.min(GAP.most, Math.floor((width - columns * box) / gaps)) : 0;
  return {
    box,
    start: (column: number) => column * (box + gap),
    width: columns * box + gaps * gap,
  };
}

/**
 * What a key opens, directly and through what lies behind: a card with a drawing of every way a
 * thief can go. The thickness of a line and the number on it say how likely the thief gets that far.
 * One way is always drawn in ink and told step by step: the one to the box under the pointer or the
 * focus, otherwise the one that costs most.
 */
export function OpensGraph({ opens }: { opens: Opens }) {
  const t = useTranslations('credential');
  const format = useFormat();
  const { workspace } = useWorkspace();
  const [ref, width] = useWidth();
  const layout = useMemo(() => layoutOpens(opens), [opens]);
  if (!layout?.places.length) {
    return (
      <Card>
        <CardHeader title={t('opens')} note={t('opensNothing')} />
      </Card>
    );
  }
  const size = measure(width, layout.columns);
  return (
    <Card data-opens={layout.places.length}>
      <CardHeader
        title={t('opens')}
        note={t.rich('opensNote', {
          total: format.moneyShort(opens.total),
          mark: (inside) => <Mark>{inside}</Mark>,
        })}
      />
      <CardContent>
        <div ref={ref}>
          {width === 0 ? null : size ? (
            <Drawing layout={layout} size={size} />
          ) : (
            <div className="border-t">
              <Nested places={layout.root.next} />
            </div>
          )}
        </div>
        {workspace.isSimulated ? null : (
          <p className="mt-4 text-xs text-muted-foreground">{t('opensGuess')}</p>
        )}
      </CardContent>
    </Card>
  );
}

function Drawing({
  layout,
  size,
}: {
  layout: OpensLayout;
  size: NonNullable<ReturnType<typeof measure>>;
}) {
  const t = useTranslations('credential');
  const t2 = useText();
  const format = useFormat();
  const [pointed, setPointed] = useState<string | null>(null);

  const { root, places, rows } = layout;
  const chosen = places.find((place) => place.key === pointed) ?? worstOf(layout);
  const way = chosen ? wayTo(layout, chosen.key) : [];
  const onWay = new Set(way.map((place) => place.key));

  const middle = (place: Place) => (place.row + 0.5) * ROW;
  const from = new Map([root, ...places].map((place) => [place.key, place]));
  const line = (place: Place) => {
    const before = from.get(place.step?.from ?? '') ?? root;
    const x = size.start(before.column) + size.box;
    return `M${x},${middle(before)}H${x + TURN}V${middle(place)}H${size.start(place.column)}`;
  };
  // What is drawn later lies on top: thin lines below thick ones, the way in ink above all.
  const lines = [...places].sort(
    (a, b) => Number(onWay.has(a.key)) - Number(onWay.has(b.key)) || a.probability - b.probability,
  );

  return (
    <div className="flex flex-wrap items-start gap-x-8 gap-y-5">
      <div
        role="group"
        aria-label={t('opens')}
        className="relative shrink-0"
        style={{ width: size.width, height: rows * ROW }}
        onPointerLeave={(event) => event.pointerType === 'mouse' && setPointed(null)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setPointed(null);
        }}
      >
        <svg
          width={size.width}
          height={rows * ROW}
          className="absolute inset-0 rtl:-scale-x-100"
          aria-hidden
        >
          {lines.map((place) => (
            <path
              key={place.key}
              d={line(place)}
              fill="none"
              strokeWidth={1 + 6 * place.probability}
              className={cn(
                'transition-[stroke]',
                onWay.has(place.key) ? 'stroke-foreground' : 'stroke-axis',
              )}
            />
          ))}
        </svg>
        <div
          className="absolute -translate-y-1/2 rounded-md border border-foreground bg-bar px-2.5 py-2 text-background"
          style={{ insetInlineStart: 0, top: middle(root), width: size.box }}
        >
          <span className="block caps text-background/75">{t('place.key')}</span>
          <span className="line-clamp-2 text-sm/4.5 font-semibold">
            <bdi>{t2(root.name)}</bdi>
          </span>
        </div>
        {places.map((place) => {
          const active = place.key === chosen?.key;
          return (
            <div key={place.key}>
              <span
                className={cn(
                  'absolute -translate-y-1/2 bg-card px-1 font-mono text-xs whitespace-nowrap tabular',
                  onWay.has(place.key) ? 'font-bold' : 'text-muted-foreground',
                )}
                style={{
                  insetInlineEnd: size.width - size.start(place.column) + 9,
                  top: middle(place),
                }}
                aria-hidden
              >
                {format.probability(place.probability)}
              </span>
              <button
                type="button"
                data-place={place.key}
                data-chosen={active || undefined}
                onPointerEnter={() => setPointed(place.key)}
                onFocus={() => setPointed(place.key)}
                onClick={() => setPointed(place.key)}
                className={cn(
                  'absolute -translate-y-1/2 cursor-pointer rounded-md border px-2.5 py-2 text-start transition-colors',
                  active
                    ? 'border-foreground bg-bar text-background'
                    : onWay.has(place.key)
                      ? 'border-foreground bg-card'
                      : 'border-input bg-card',
                )}
                style={{
                  insetInlineStart: size.start(place.column),
                  top: middle(place),
                  width: size.box,
                }}
              >
                <span className="flex items-baseline justify-between gap-2">
                  <span
                    className={cn('caps', active ? 'text-background/75' : 'text-muted-foreground')}
                  >
                    {t(`place.${place.kind}`)}
                  </span>
                  {place.value > 0 ? (
                    <span className="font-mono text-xs font-bold whitespace-nowrap tabular">
                      {format.moneyShort(place.value)}
                    </span>
                  ) : null}
                </span>
                <span className="line-clamp-2 text-sm/4.5 font-medium">{t2(place.name)}</span>
                <span className="sr-only">{format.probability(place.probability)}</span>
              </button>
            </div>
          );
        })}
      </div>
      {chosen ? <Way way={way} chosen={chosen} /> : null}
    </div>
  );
}

/** The chosen way in words, one step after the other. */
function Way({ way, chosen }: { way: readonly Place[]; chosen: Place }) {
  const t = useTranslations('credential');
  const t2 = useText();
  const format = useFormat();
  return (
    <div className="min-w-0 flex-1 basis-80 border-t pt-3 text-sm" data-way={chosen.key}>
      <p className="caps text-muted-foreground">{t('way')}</p>
      <div aria-live="polite">
        <p className="mt-1 text-base font-bold">{t2(chosen.name)}</p>
        <p className="mt-0.5 text-pretty text-muted-foreground">
          {t(chosen.value > 0 ? 'reached' : 'reachedOnly', {
            probability: format.probability(chosen.probability),
            value: format.moneyShort(chosen.value),
          })}
        </p>
        <ol className="mt-3 flex flex-wrap gap-x-5 gap-y-2.5">
          {way.map((place) => (
            <li key={place.key} className="flex flex-1 basis-40 gap-2.5">
              <span className="font-mono text-xs/5 font-bold tabular">
                {format.probability(place.step?.probability)}
              </span>
              <span className="min-w-0">
                <span className="block font-medium text-pretty">{t2(place.name)}</span>
                {place.step ? (
                  <span className="block text-pretty text-muted-foreground">
                    {t2(place.step.how)}
                  </span>
                ) : null}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** The same ways for narrow places: what lies behind something is indented below it. */
function Nested({ places }: { places: readonly Place[] }) {
  const t2 = useText();
  const format = useFormat();
  return (
    <ul className="text-sm">
      {places.map((place) => (
        <li key={place.key} data-place={place.key}>
          <div className="flex items-baseline gap-3 border-b py-2">
            <span className="w-9 shrink-0 font-mono text-xs text-muted-foreground tabular">
              {format.probability(place.probability)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium text-pretty">{t2(place.name)}</span>
              {place.step ? (
                <span className="block text-xs text-pretty text-muted-foreground">
                  {t2(place.step.how)}
                </span>
              ) : null}
            </span>
            {place.value > 0 ? (
              <span className="shrink-0 font-mono text-xs font-bold whitespace-nowrap tabular">
                {format.moneyShort(place.value)}
              </span>
            ) : null}
          </div>
          {place.next.length ? (
            <div className="ms-2.5 border-s border-axis ps-3">
              <Nested places={place.next} />
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
