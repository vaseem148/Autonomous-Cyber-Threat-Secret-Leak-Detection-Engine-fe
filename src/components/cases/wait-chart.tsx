'use client';

import { useLocale, useTranslations } from 'next-intl';
import { type KeyboardEvent, type PointerEvent, useState } from 'react';
import {
  ChartFrame,
  ChartTooltip,
  Legend,
  LineKey,
  TooltipRow,
} from '@/components/charts/chart-frame';
import { ChartText, textWidth } from '@/components/charts/chart-text';
import { directionOf } from '@/i18n/routing';
import type { Plan } from '@/lib/api/types';
import { linearScale, niceTicks } from '@/lib/charts/scale';
import { useWidth } from '@/lib/hooks/use-width';
import { useFormat } from '@/lib/use-format';
import { after } from './after';
import { cheapestHour, printed } from './costs';
import { COST_COLORS } from './option-list';

const HEIGHT = 232;
/** Room for the name of the cheapest hour above, and for hours and clock times below. */
const TOP = 24;
const BOTTOM = 40;
const HOUR = 3_600_000;

type CurvePoint = Plan['curve'][number];

/**
 * What it costs if the old key dies after 0 to 48 hours. One column per hour, stacked like the bars
 * of the options, and a stroke of highlighter at the cheapest one.
 */
export function WaitChart({ plan }: { plan: Plan }) {
  const t = useTranslations('cases');
  const format = useFormat();
  const start = Date.parse(plan.at);
  const clock = (hour: number) => new Date(start + hour * HOUR).toISOString();
  /** Theft, downtime and their sum, as they are printed. */
  const costs = (point: CurvePoint) => {
    const { theft, downtime, total } = printed(point);
    return [theft, downtime, total].map((value) => format.money(value));
  };
  const length = (hour: number) =>
    hour ? t('deadAfter', { duration: after(format.hours(hour)) }) : t('now');
  const name = (hour: number) => {
    const at = clock(hour);
    return format.list([length(hour), ...(hour ? [format.weekday(at)] : []), format.time(at)]);
  };
  return (
    <ChartFrame
      title={t('waiting')}
      note={t('waitingNote')}
      table={() => ({
        head: [t('keyDies'), t('theft'), t('downtime'), t('together')],
        rows: plan.curve.map((point) => ({
          key: String(point.hour),
          cells: [
            <span key="hour" className="block">
              {length(point.hour)}
              <span className="block text-xs font-normal text-muted-foreground">
                {format.date(clock(point.hour))} {format.time(clock(point.hour))}
              </span>
            </span>,
            ...costs(point),
          ],
        })),
      })}
    >
      <Legend
        className="mb-1"
        items={[
          { key: 'theft', label: t('theft'), color: COST_COLORS.theft, shape: 'area' },
          { key: 'downtime', label: t('downtime'), color: COST_COLORS.downtime, shape: 'area' },
        ]}
      />
      <Columns curve={plan.curve} name={name} costs={costs} clock={clock} />
    </ChartFrame>
  );
}

function Columns({
  curve,
  name,
  costs,
  clock,
}: {
  curve: Plan['curve'];
  name: (hour: number) => string;
  costs: (point: CurvePoint) => string[];
  clock: (hour: number) => string;
}) {
  const t = useTranslations('cases');
  const format = useFormat();
  const locale = useLocale();
  const [ref, width] = useWidth();
  const [active, setActive] = useState<number | null>(null);

  const most = Math.max(...curve.map((point) => point.theftCost + point.downtimeCost), 1);
  const ticks = niceTicks(0, most, 3);
  const left = Math.ceil(Math.max(...ticks.map((tick) => textWidth(format.moneyShort(tick))))) + 12;
  const bottom = HEIGHT - BOTTOM;
  const y = linearScale([0, ticks.at(-1) ?? 1], [bottom, TOP]);
  const band = Math.max(0, width - left) / curve.length;
  const size = Math.max(2, band - (band > 8 ? 3 : 1));
  const centre = (index: number) => left + band * (index + 0.5);
  const best = cheapestHour(curve);
  const every = width < 480 ? 24 : 12;

  const locate = (event: PointerEvent<SVGSVGElement>) => {
    const x = event.clientX - event.currentTarget.getBoundingClientRect().left - left;
    setActive(Math.min(curve.length - 1, Math.max(0, Math.floor(x / (band || 1)))));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (step) {
      event.preventDefault();
      setActive((now) =>
        now === null ? best : Math.min(curve.length - 1, Math.max(0, now + step)),
      );
    } else if (event.key === 'Escape') setActive(null);
  };

  // The name of the cheapest hour stands over its column, and moves inwards at the edges.
  const label = t('cheapestHour', { time: best ? format.time(clock(best)) : t('now') });
  const half = textWidth(label) / 2 + 4;
  const labelX = Math.min(width - half, Math.max(left + half, centre(best)));
  const shown = active === null ? null : curve[active];
  const [theft, downtime, together] = shown ? costs(shown) : [];

  return (
    <div
      ref={ref}
      dir="ltr"
      className="relative"
      style={{ height: HEIGHT }}
      tabIndex={0}
      role="group"
      aria-label={t('waiting')}
      onKeyDown={onKeyDown}
      onBlur={() => setActive(null)}
    >
      {width > 0 ? (
        <svg
          width={width}
          height={HEIGHT}
          onPointerMove={locate}
          onPointerDown={locate}
          // After a tap the numbers stay until another place is tapped.
          onPointerLeave={(event) => event.pointerType === 'mouse' && setActive(null)}
          className="touch-pan-y"
          aria-hidden
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <path
                d={`M${left},${y(tick)}H${width}`}
                stroke={tick === 0 ? 'var(--axis)' : 'var(--grid)'}
              />
              <ChartText anchor="right" x={left - 8} y={y(tick)} dy="0.32em">
                {format.moneyShort(tick)}
              </ChartText>
            </g>
          ))}
          <rect
            x={centre(best) - Math.max(band, 7) / 2}
            y={TOP - 4}
            width={Math.max(band, 7)}
            height={bottom - TOP + 4}
            fill="var(--mark)"
            data-best={best}
          />
          <ChartText
            anchor="center"
            x={labelX}
            y={TOP - 11}
            className="fill-foreground font-semibold"
          >
            {label}
          </ChartText>
          {active === null ? null : (
            <rect
              x={left + band * active}
              y={TOP}
              width={band}
              height={bottom - TOP}
              className="fill-foreground/10"
            />
          )}
          {curve.map((point, index) => {
            const x = centre(index) - size / 2;
            const taken = bottom - y(point.theftCost);
            const total = bottom - y(point.theftCost + point.downtimeCost);
            // A thin line of paper keeps the two costs apart where both can be seen.
            const gap = taken > 1 && total - taken > 2 ? 1 : 0;
            return (
              <g key={point.hour}>
                <rect
                  x={x}
                  y={bottom - taken}
                  width={size}
                  height={taken}
                  fill={COST_COLORS.theft}
                />
                <rect
                  x={x}
                  y={bottom - total}
                  width={size}
                  height={Math.max(0, total - taken - gap)}
                  fill={COST_COLORS.downtime}
                />
              </g>
            );
          })}
          {curve.map((point, index) => {
            if (point.hour % every) return null;
            const last = index === curve.length - 1;
            const anchor = index === 0 ? 'left' : last ? 'right' : 'center';
            const x = index === 0 ? left : last ? width : centre(index);
            return (
              <g key={point.hour}>
                <path d={`M${centre(index)},${bottom}v4`} stroke="var(--axis)" />
                <ChartText
                  anchor={anchor}
                  x={x}
                  y={bottom + 17}
                  className="fill-foreground font-semibold"
                >
                  {point.hour ? format.hours(point.hour) : t('now')}
                </ChartText>
                <ChartText anchor={anchor} x={x} y={bottom + 32}>
                  {format.time(clock(point.hour))}
                </ChartText>
              </g>
            );
          })}
        </svg>
      ) : null}
      {shown ? (
        <ChartTooltip
          x={centre(active ?? 0)}
          width={width}
          title={name(shown.hour)}
          dir={directionOf(locale)}
        >
          <ul>
            <TooltipRow
              sign={<LineKey color={COST_COLORS.theft} shape="area" />}
              label={t('theft')}
              value={theft}
            />
            <TooltipRow
              sign={<LineKey color={COST_COLORS.downtime} shape="area" />}
              label={t('downtime')}
              value={downtime}
            />
            <TooltipRow label={t('together')} value={together} />
          </ul>
        </ChartTooltip>
      ) : null}
    </div>
  );
}
