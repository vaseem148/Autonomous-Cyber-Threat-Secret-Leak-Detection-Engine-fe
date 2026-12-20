'use client';

import { useTranslations } from 'next-intl';
import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Legend } from '@/components/charts/chart-frame';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { Link } from '@/i18n/navigation';
import type { Live } from '@/lib/api/types';
import { prefersCalm } from '@/lib/hooks/use-tween';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { KeyTile } from './key-tile';
import { closedCase, type useNews } from './news';

/** On a phone the rest waits behind a button. The keys with signs of a stranger come first. */
const ON_A_PHONE = 12;
/** Height of the bar that stays on top and of one tile, about. */
const HEADER = 56;
const TILE = 170;

/** Tiles slide to their new places when the order changes, so that the eye can follow a key. */
function useSlide(order: readonly string[]) {
  const list = useRef<HTMLUListElement>(null);
  const places = useRef({ width: 0, at: new Map<string, readonly [number, number]>() });
  const key = order.join('|');
  useLayoutEffect(() => {
    const node = list.current;
    if (!node) return;
    const before = places.current;
    const still = prefersCalm() || before.width !== node.clientWidth;
    const at = new Map<string, readonly [number, number]>();
    for (const tile of node.querySelectorAll<HTMLElement>(':scope > [data-key]')) {
      const name = tile.dataset.key ?? '';
      if (!tile.offsetParent) continue; // Hidden on a phone.
      at.set(name, [tile.offsetLeft, tile.offsetTop]);
      const from = before.at.get(name);
      const [x, y] = from ? [from[0] - tile.offsetLeft, from[1] - tile.offsetTop] : [0, 0];
      if (still || (x === 0 && y === 0)) continue;
      tile.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], {
        duration: 520,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      });
    }
    places.current = { width: node.clientWidth, at };
  }, [key]);
  return list;
}

/** A thief was just set on a key, which now comes first. On a small screen that is out of sight. */
function useShowStart(list: RefObject<HTMLElement | null>, watched: string | null) {
  const [before] = useState(watched);
  useEffect(() => {
    const top = list.current?.getBoundingClientRect().top;
    if (!watched || watched === before || top === undefined) return;
    if (top > HEADER && top + TILE < window.innerHeight) return;
    list.current?.scrollIntoView({ behavior: prefersCalm() ? 'auto' : 'smooth' });
  }, [list, watched, before]);
}

/** Every key of the company on one wall, the ones with signs of a stranger first. */
export function Wall({
  live,
  news,
  className,
}: {
  live: Live;
  news: ReturnType<typeof useNews>;
  className?: string;
}) {
  const t = useTranslations('live.wall');
  const format = useFormat();
  const { now, oddsOf, order, watched } = news;
  const list = useSlide(order);
  useShowStart(list, watched);
  const [all, setAll] = useState(false);
  const credentials = order.flatMap((key) => live.credentials.filter((row) => row.key === key));
  return (
    <Card className={cn('scroll-mt-28', className)} id="keys">
      <CardHeader
        title={t('title')}
        note={t('note', { odds: format.odds(live.alarmLine), rate: live.falseAlarmsPerMonth })}
      />
      <Legend
        className="px-4 sm:px-5"
        items={[
          { key: 'known', label: t('known'), color: 'var(--plain)', shape: 'area' },
          { key: 'strangers', label: t('strangers'), color: 'var(--alarm)', shape: 'area' },
          { key: 'line', label: t('line'), color: 'var(--alarm)' },
        ]}
      />
      {credentials.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-4 sm:px-5">
          <p className="max-w-xl text-sm text-pretty text-muted-foreground">{t('none')}</p>
          <Button variant="outline" size="sm" asChild>
            <Link href="/settings?tab=keys">{t('noneAction')}</Link>
          </Button>
        </div>
      ) : null}
      {/* Every tile draws its own end and bottom line; the card closes the outer two. */}
      <ul
        ref={list}
        className="relative -me-px -mb-px grid scroll-mt-32 grid-cols-[repeat(auto-fill,minmax(min(10rem,50%),1fr))] border-t"
      >
        {credentials.map((credential, index) => (
          <KeyTile
            key={credential.key}
            credential={credential}
            logOdds={oddsOf(credential)}
            line={live.alarmLine}
            closed={closedCase(credential, live.cases, now)}
            watched={credential.name === watched}
            className={cn(!all && index >= ON_A_PHONE && 'max-sm:hidden')}
          />
        ))}
      </ul>
      {!all && credentials.length > ON_A_PHONE ? (
        <div className="border-t p-3 sm:hidden">
          <Button variant="outline" className="w-full" onClick={() => setAll(true)}>
            {t('showAll', { count: credentials.length })}
          </Button>
        </div>
      ) : null}
    </Card>
  );
}
