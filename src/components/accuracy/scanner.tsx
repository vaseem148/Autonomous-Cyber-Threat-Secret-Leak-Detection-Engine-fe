'use client';

import { useTranslations } from 'next-intl';
import { ChartFrame, Legend } from '@/components/charts/chart-frame';
import { TimeChart } from '@/components/charts/time-chart';
import { Mark } from '@/components/mark';
import { Redacted } from '@/components/redacted';
import { Stamp } from '@/components/stamp';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Table, Td, Th } from '@/components/ui/table';
import { Link } from '@/i18n/navigation';
import type { Accuracy } from '@/lib/api/types';
import { useText } from '@/lib/text';
import { useFormat } from '@/lib/use-format';
import { BarCell, Question } from './parts';

type Scanner = Accuracy['scanner'];

function Methods({ scanner }: { scanner: Scanner }) {
  const t = useTranslations('accuracy');
  const text = useText();
  const format = useFormat();
  return (
    <Card className="xl:col-span-2">
      <CardHeader title={t('scanner.methods')} />
      <Table label={t('scanner.methods')} className="min-w-2xl">
        <thead>
          <tr>
            <Th className="ps-4 sm:ps-5">{t('method')}</Th>
            <Th className="w-1/4">{t('scanner.right')}</Th>
            <Th className="w-1/4">{t('scanner.finds')}</Th>
            <Th end>{t('scanner.falseReports')}</Th>
            <Th end className="pe-4 sm:pe-5">
              {t('scanner.missed')}
            </Th>
          </tr>
        </thead>
        <tbody>
          {scanner.methods.map((method) => {
            const ours = method.key === 'kashif';
            const right = format.percent(method.precision);
            return (
              <tr key={method.key} data-method={method.key}>
                <Th scope="row" className="ps-4 whitespace-normal sm:ps-5">
                  {text(method.name)}
                </Th>
                <Td>
                  <BarCell
                    share={method.precision}
                    text={ours ? <Mark>{right}</Mark> : right}
                    strong={ours}
                  />
                </Td>
                <Td>
                  <BarCell
                    share={method.recall}
                    text={format.percent(method.recall)}
                    strong={ours}
                  />
                </Td>
                <Td end>{format.number(method.falseAlarms)}</Td>
                <Td end className="pe-4 sm:pe-5">
                  {format.number(method.missed)}
                </Td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </Card>
  );
}

function Curve({ scanner }: { scanner: Scanner }) {
  const t = useTranslations('accuracy.scanner');
  const format = useFormat();
  const percent = (value: number) => format.percent(value);
  const limit = percent(scanner.threshold);
  const chosen = scanner.curve.reduce(
    (best, point, index) =>
      Math.abs(point.threshold - scanner.threshold) <
      Math.abs(scanner.curve[best].threshold - scanner.threshold)
        ? index
        : best,
    0,
  );
  const series = [
    {
      key: 'right',
      label: t('right'),
      color: 'var(--foreground)',
      values: scanner.curve.map((point) => point.precision),
    },
    {
      key: 'finds',
      label: t('finds'),
      color: 'var(--safe)',
      values: scanner.curve.map((point) => point.recall),
      dashed: true,
    },
  ];
  const lowest = Math.min(...series.flatMap((item) => item.values));
  return (
    <ChartFrame
      title={t('curve')}
      note={t('curveNote', { limit })}
      table={() => ({
        head: [t('limitHead'), t('right'), t('finds')],
        rows: scanner.curve.map((point) => ({
          key: String(point.threshold),
          cells: [percent(point.threshold), percent(point.precision), percent(point.recall)],
        })),
      })}
    >
      <Legend
        items={[
          ...series.map(({ key, label, color, dashed }) => ({
            key,
            label,
            color,
            shape: dashed ? ('dash' as const) : ('line' as const),
          })),
          { key: 'limit', label: t('limit', { value: limit }), color: 'var(--alarm)' },
        ]}
      />
      <TimeChart
        label={t('curve')}
        points={scanner.curve.map((point) => ({
          key: String(point.threshold),
          title: t('limit', { value: percent(point.threshold) }),
          label: percent(point.threshold),
        }))}
        series={series}
        format={percent}
        fromZero={lowest < 0.6}
        bands={[
          {
            from: chosen,
            to: chosen,
            label: '',
            color: 'var(--alarm)',
          },
        ]}
        height={230}
      />
    </ChartFrame>
  );
}

function Mistakes({ scanner }: { scanner: Scanner }) {
  const t = useTranslations('accuracy.scanner');
  const text = useText();
  const format = useFormat();
  return (
    <Card>
      <CardHeader title={t('mistakes')} note={t('mistakesNote')} />
      {scanner.mistakes.length ? (
        <Table label={t('mistakes')} wrapClassName="max-h-80">
          <thead className="sticky top-0 bg-card">
            <tr>
              <Th className="ps-4 sm:ps-5">{t('string')}</Th>
              <Th end>{t('said')}</Th>
              <Th className="pe-4 sm:pe-5">{t('truth')}</Th>
            </tr>
          </thead>
          <tbody>
            {scanner.mistakes.map((item) => (
              <tr key={item.secretId} data-mistake>
                <Td className="ps-4 sm:ps-5">
                  <Link
                    href={`/secrets/${item.secretId}`}
                    className="font-semibold underline decoration-input underline-offset-4 hover:decoration-foreground"
                  >
                    {text(item.name)}
                  </Link>
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <Redacted mask={item.mask} />
                    <bdi className="min-w-0 font-mono wrap-anywhere text-muted-foreground">
                      {item.path}
                    </bdi>
                  </span>
                </Td>
                <Td end>{format.probability(item.probability)}</Td>
                <Td className="pe-4 sm:pe-5">
                  <Stamp tone={item.real ? 'alarm' : 'quiet'}>
                    {item.real ? t('real') : t('notReal')}
                  </Stamp>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <CardContent>
          <p className="text-sm text-muted-foreground">{t('mistakesNone')}</p>
        </CardContent>
      )}
    </Card>
  );
}

export function ScannerReport({ scanner }: { scanner: Scanner }) {
  const t = useTranslations('accuracy.scanner');
  const format = useFormat();
  return (
    <Question
      number={1}
      title={t('title')}
      body={t('body', {
        commits: format.number(scanner.commits),
        real: format.number(scanner.real),
        fake: format.number(scanner.lookalikes),
      })}
    >
      <Methods scanner={scanner} />
      <Curve scanner={scanner} />
      <Mistakes scanner={scanner} />
    </Question>
  );
}
