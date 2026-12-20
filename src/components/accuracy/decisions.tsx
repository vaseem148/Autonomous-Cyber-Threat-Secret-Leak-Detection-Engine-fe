'use client';

import { useTranslations } from 'next-intl';
import { Mark } from '@/components/mark';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Table, Td, Th } from '@/components/ui/table';
import type { Accuracy } from '@/lib/api/types';
import { useText } from '@/lib/text';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { decades, logShare } from './log-scale';
import { OpenTimes } from './open-times';
import { Question } from './parts';

type Decisions = Accuracy['decisions'];

/**
 * A dot per method on a scale of powers of ten. Bars would show the dearest method and nothing else:
 * it costs some hundred times as much as the cheapest.
 */
function Costs({ decisions }: { decisions: Decisions }) {
  const t = useTranslations('accuracy');
  const text = useText();
  const format = useFormat();
  const ticks = decades(
    decisions.methods.map((method) => method.total),
    100,
  );
  const least = Math.min(...decisions.methods.map((method) => method.total));
  const at = (value: number) =>
    `${logShare(value, ticks[0], ticks.at(-1) ?? ticks[0] * 10) * 100}%`;
  return (
    <Card>
      <CardHeader title={t('decisions.costs')} note={t('decisions.costsNote')} />
      <CardContent className="pb-2">
        <div className="relative px-6" aria-hidden>
          <ol className="relative h-5">
            {ticks.map((tick) => (
              <li
                key={tick}
                className="absolute -translate-x-1/2 text-[11px] whitespace-nowrap text-muted-foreground tabular rtl:translate-x-1/2"
                style={{ insetInlineStart: at(tick) }}
              >
                {format.moneyShort(tick)}
              </li>
            ))}
          </ol>
          <div className="relative">
            {ticks.map((tick) => (
              <span
                key={tick}
                className="absolute inset-y-0 w-px bg-grid"
                style={{ insetInlineStart: at(tick) }}
              />
            ))}
            {decisions.methods.map((method) => {
              const ours = method.key === 'kashif';
              return (
                <div key={method.key} className="relative h-11">
                  <span className="absolute inset-x-0 top-7 h-px bg-border" />
                  <span
                    className={cn(
                      'absolute top-7 size-3 -translate-x-1/2 -translate-y-1/2 rtl:translate-x-1/2',
                      ours ? 'bg-foreground' : 'bg-plain',
                      method.total === least && 'ring-4 ring-mark',
                    )}
                    style={{ insetInlineStart: at(method.total) }}
                  />
                  <span className="absolute start-0 top-1 text-xs font-medium">
                    <span className="bg-card pe-1">{text(method.name)}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
      <Table label={t('decisions.costs')} className="min-w-md border-t">
        <thead>
          <tr>
            <Th className="ps-4 sm:ps-5">{t('method')}</Th>
            <Th end>{t('decisions.downtime')}</Th>
            <Th end>{t('decisions.theft')}</Th>
            <Th end className="pe-4 sm:pe-5">
              {t('decisions.total')}
            </Th>
          </tr>
        </thead>
        <tbody>
          {decisions.methods.map((method) => {
            const ours = method.key === 'kashif';
            const total = format.money(method.total);
            return (
              <tr key={method.key} data-method={method.key}>
                <Th scope="row" className="ps-4 whitespace-normal sm:ps-5">
                  {text(method.name)}
                </Th>
                <Td end>{format.money(method.downtime)}</Td>
                <Td end>{format.money(method.theft)}</Td>
                <Td end className={cn('pe-4 sm:pe-5', ours && 'font-bold')}>
                  {method.total === least ? <Mark>{total}</Mark> : total}
                </Td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </Card>
  );
}

export function DecisionReport({ accuracy }: { accuracy: Accuracy }) {
  const t = useTranslations('accuracy.decisions');
  const { decisions } = accuracy;
  return (
    <Question number={3} title={t('title')} body={t('body', { count: decisions.cases })}>
      <Costs decisions={decisions} />
      <OpenTimes accuracy={accuracy} />
    </Question>
  );
}
