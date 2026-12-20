'use client';

import { useLocale, useTranslations } from 'next-intl';
import { type PointerEvent, useMemo, useState } from 'react';
import { ChartFrame, ChartTooltip, TooltipRow } from '@/components/charts/chart-frame';
import { ChartText, textWidth } from '@/components/charts/chart-text';
import { directionOf } from '@/i18n/routing';
import type { Accuracy } from '@/lib/api/types';
import { useWidth } from '@/lib/hooks/use-width';
import { useFormat } from '@/lib/use-format';
import { useWorkspace } from '@/lib/workspace';
import { logShare, median } from './log-scale';

type OpenTime = Accuracy['openTimes'][number];

const HEIGHT = 300;
const TOP = 22;
const BOTTOM = 26;
const REACH = 26; // how far from a dot the pointer may be, in pixels
const TICKS = [1 / 12, 1, 24, 7 * 24, 60 * 24]; // hours: 5 minutes, an hour, a day, a week, 60 days

const colorOf = (item: OpenTime) =>
  item.stillOpen ? 'var(--alarm)' : item.before ? 'var(--plain)' : 'var(--safe)';

/** Every leaked secret: when it leaked, and how long it worked after that. */
export function OpenTimes({ accuracy }: { accuracy: Accuracy }) {
  const t = useTranslations('accuracy.decisions');
  const direction = directionOf(useLocale());
  const format = useFormat();
  const { workspace } = useWorkspace();
  const [ref, width] = useWidth();
  const [active, setActive] = useState<number | null>(null);
  const { openTimes: items } = accuracy;

  const half = useMemo(() => {
    const hours = (before: boolean) =>
      median(items.filter((item) => item.before === before).map((item) => item.hours));
    return { before: hours(true), after: hours(false) };
  }, [items]);

  const from = Date.parse(accuracy.since);
  const to = Date.parse(accuracy.until);
  const left = Math.ceil(Math.max(...TICKS.map((tick) => textWidth(format.hours(tick))))) + 12;
  const right = 12;
  const x = (time: number) => left + ((time - from) / (to - from)) * (width - left - right);
  const y = (hours: number) =>
    HEIGHT - BOTTOM - logShare(hours, TICKS[0], TICKS[TICKS.length - 1]) * (HEIGHT - TOP - BOTTOM);
  const days = Math.max(2, Math.min(7, Math.floor((width - left) / 90)));
  const installed = workspace.installedAt ? x(Date.parse(workspace.installedAt)) : null;

  const nearest = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const [px, py] = [event.clientX - box.left, event.clientY - box.top];
    let found: number | null = null;
    let least = REACH;
    items.forEach((item, index) => {
      const distance = Math.hypot(x(Date.parse(item.leakedAt)) - px, y(item.hours) - py);
      if (distance < least) [found, least] = [index, distance];
    });
    setActive(found);
  };
  const shown = active === null ? undefined : items[active];
  const place = (item: OpenTime) => (item.isPublic ? t('public') : t('private'));

  return (
    <ChartFrame
      title={t('open')}
      note={t('openNote', {
        before: format.hours(half.before),
        after: format.hours(half.after),
      })}
      table={() => ({
        head: [t('leaked'), t('where'), t('valid')],
        rows: items.toReversed().map((item) => ({
          key: item.secretId,
          cells: [
            format.dateTime(item.leakedAt),
            place(item),
            item.stillOpen ? t('still') : format.hours(item.hours),
          ],
        })),
      })}
    >
      <ul className="mb-2 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
        <li className="flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-plain" aria-hidden />
          {t('private')}
        </li>
        <li className="flex items-center gap-2">
          <span className="size-2.5 rounded-full border-2 border-plain" aria-hidden />
          {t('public')}
        </li>
        {items.some((item) => item.stillOpen) ? (
          <li className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-alarm" aria-hidden />
            {t('still')}
          </li>
        ) : null}
      </ul>
      <div ref={ref} dir="ltr" className="relative" style={{ height: HEIGHT }}>
        {width > 0 ? (
          <svg
            width={width}
            height={HEIGHT}
            onPointerMove={nearest}
            onPointerDown={nearest}
            onPointerLeave={(event) => event.pointerType === 'mouse' && setActive(null)}
            aria-hidden
          >
            {TICKS.map((tick) => (
              <g key={tick}>
                <path d={`M${left},${y(tick)}H${width - right}`} stroke="var(--grid)" />
                <ChartText anchor="right" x={left - 8} y={y(tick)} dy="0.32em">
                  {format.hours(tick)}
                </ChartText>
              </g>
            ))}
            {Array.from({ length: days }, (_, index) => {
              const time = from + ((to - from) * (index + 0.5)) / days;
              return (
                <ChartText key={index} anchor="center" x={x(time)} y={HEIGHT - 7}>
                  {format.date(new Date(time).toISOString())}
                </ChartText>
              );
            })}
            {installed === null ? null : (
              <g>
                <path
                  d={`M${installed},${TOP - 14}V${HEIGHT - BOTTOM}`}
                  stroke="var(--foreground)"
                  strokeWidth={1.5}
                />
                <ChartText x={installed + 6} y={TOP - 6} className="fill-foreground">
                  {t('installed')}
                </ChartText>
              </g>
            )}
            {items.map((item, index) => (
              <circle
                key={item.secretId}
                data-dot={item.before ? 'before' : 'since'}
                cx={x(Date.parse(item.leakedAt))}
                cy={y(item.hours)}
                r={index === active ? 6 : 4}
                fill={item.isPublic ? 'var(--card)' : colorOf(item)}
                stroke={item.isPublic ? colorOf(item) : 'var(--card)'}
                strokeWidth={item.isPublic ? 2.5 : 1}
              />
            ))}
          </svg>
        ) : null}
        {shown ? (
          <ChartTooltip
            x={x(Date.parse(shown.leakedAt))}
            width={width}
            title={place(shown)}
            dir={direction}
          >
            <ul>
              <TooltipRow label={t('leaked')} value={format.dateTime(shown.leakedAt)} />
              <TooltipRow
                label={t('valid')}
                value={shown.stillOpen ? t('still') : format.hours(shown.hours)}
              />
            </ul>
          </ChartTooltip>
        ) : null}
      </div>
    </ChartFrame>
  );
}
