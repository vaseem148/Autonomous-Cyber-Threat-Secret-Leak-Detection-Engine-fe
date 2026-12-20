'use client';

import { ChartSplineIcon, Table2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Table, Td, Th } from '@/components/ui/table';
import { Segmented } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

export interface TableData {
  head: string[];
  rows: { key: string; cells: ReactNode[] }[];
}

/** Switches a chart to its numbers and back. */
export function useChartView() {
  const t = useTranslations('charts');
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const toggle = (
    <Segmented
      label={t('view')}
      value={view}
      onChange={setView}
      options={[
        { value: 'chart', label: t('chart'), icon: <ChartSplineIcon aria-hidden /> },
        { value: 'table', label: t('table'), icon: <Table2Icon aria-hidden /> },
      ]}
    />
  );
  return { view, toggle } as const;
}

/**
 * A panel with a chart and its table twin: every number a chart shows can also be read, copied and
 * reached by a screen reader as a plain table.
 */
export function ChartFrame({
  title,
  note,
  actions,
  table,
  children,
  footer,
  className,
}: {
  title: ReactNode;
  note?: ReactNode;
  actions?: ReactNode;
  table: () => TableData;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  const { view, toggle } = useChartView();
  return (
    <Card className={cn('flex flex-col', className)}>
      <CardHeader
        title={title}
        note={note}
        actions={
          <>
            {actions}
            {toggle}
          </>
        }
      />
      <CardContent className="flex flex-1 flex-col">
        <div className="flex-1">{view === 'chart' ? children : <DataTable data={table()} />}</div>
        {footer ? (
          <div className="mt-4 border-t pt-3 text-xs text-muted-foreground">{footer}</div>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function DataTable({ data, className }: { data: TableData; className?: string }) {
  return (
    <Table label={data.head.join(', ')} wrapClassName={cn('max-h-96 border', className)}>
      <thead className="sticky top-0 bg-card">
        <tr>
          {data.head.map((cell, index) => (
            <Th key={index} end={index > 0}>
              {cell}
            </Th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.rows.map((row) => (
          <tr key={row.key}>
            {row.cells.map((cell, index) =>
              index ? (
                <Td key={index} end>
                  {cell}
                </Td>
              ) : (
                <Th key={index} scope="row">
                  {cell}
                </Th>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

export interface LegendItem {
  key: string;
  label: string;
  color: string;
  shape?: 'area' | 'line' | 'dash';
}

function Swatch({ color, shape = 'line' }: Pick<LegendItem, 'color' | 'shape'>) {
  return shape === 'area' ? (
    <span className="size-2.5 shrink-0" style={{ background: color }} aria-hidden />
  ) : (
    <svg viewBox="0 0 16 4" className="h-1 w-4 shrink-0" aria-hidden>
      <path
        d="M1 2H15"
        stroke={color}
        strokeWidth={2.5}
        strokeDasharray={shape === 'dash' ? '4 3' : undefined}
      />
    </svg>
  );
}

export function Legend({ items, className }: { items: readonly LegendItem[]; className?: string }) {
  return (
    <ul className={cn('mb-3 flex flex-wrap gap-x-5 gap-y-1.5', className)}>
      {items.map((item) => (
        <li key={item.key} className="flex items-center gap-2 text-xs text-muted-foreground">
          <Swatch color={item.color} shape={item.shape} />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

/** Hover card beside the crosshair. It flips side in the middle and never leaves the chart. */
export function ChartTooltip({
  x,
  width,
  title,
  children,
  dir,
}: {
  x: number;
  width: number;
  title: ReactNode;
  children: ReactNode;
  dir: 'ltr' | 'rtl';
}) {
  const after = x < width / 2;
  // On a narrow chart the card gets narrower first, and only then the space up to the crosshair.
  const space = <span style={{ width: (after ? x : width - x) + 12 }} />;
  return (
    <div
      dir="ltr"
      className={cn(
        'pointer-events-none absolute inset-x-0 top-1 z-20 flex',
        after ? null : 'justify-end',
      )}
    >
      {after ? space : null}
      <div
        dir={dir}
        role="status"
        className="max-w-72 shrink-999 rounded-md border border-foreground bg-popover px-3 py-2 text-xs text-popover-foreground shadow-float"
      >
        <p className="mb-1.5 min-w-34 font-semibold">{title}</p>
        {children}
      </div>
      {after ? null : space}
    </div>
  );
}

export function TooltipRow({
  sign,
  label,
  value,
  hint,
}: {
  sign?: ReactNode;
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <li className="flex items-center gap-2 py-0.5">
      {sign}
      <span className="truncate text-muted-foreground">{label}</span>
      {value === null ? null : (
        <span className="ms-auto ps-4 font-mono font-semibold whitespace-nowrap tabular">
          {value}
        </span>
      )}
      {hint ? <span className="font-mono text-muted-foreground tabular">{hint}</span> : null}
    </li>
  );
}

export const LineKey = ({ color, shape }: Pick<LegendItem, 'color' | 'shape'>) => (
  <Swatch color={color} shape={shape} />
);
