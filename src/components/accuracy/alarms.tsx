'use client';

import { useTranslations } from 'next-intl';
import { Mark } from '@/components/mark';
import { Stamp } from '@/components/stamp';
import { Card, CardHeader } from '@/components/ui/card';
import { Table, Td, Th } from '@/components/ui/table';
import type { Accuracy } from '@/lib/api/types';
import { useText } from '@/lib/text';
import { useFormat } from '@/lib/use-format';
import { BarCell, Question } from './parts';

type Alarms = Accuracy['alarms'];

const MINUTE = 1 / 60; // in hours: nothing is noticed in no time at all

function Methods({ alarms }: { alarms: Alarms }) {
  const t = useTranslations('accuracy');
  const text = useText();
  const format = useFormat();
  const most = Math.max(...alarms.methods.map((method) => method.falseAlarmsPerMonth), 1);
  return (
    <Card>
      <CardHeader
        title={t('alarms.methods')}
        note={t('alarms.allowed', { value: format.number(alarms.promisedPerMonth, 1) })}
      />
      <Table label={t('alarms.methods')} className="min-w-lg">
        <thead>
          <tr>
            <Th className="ps-4 sm:ps-5">{t('method')}</Th>
            <Th className="w-1/3">{t('alarms.falseAlarms')}</Th>
            <Th end>{t('alarms.noticed')}</Th>
            <Th end className="pe-4 sm:pe-5">
              {t('alarms.within')}
            </Th>
          </tr>
        </thead>
        <tbody>
          {alarms.methods.map((method) => {
            const ours = method.key === 'kashif';
            const rate = format.number(method.falseAlarmsPerMonth, 1);
            return (
              <tr key={method.key} data-method={method.key}>
                <Th scope="row" className="ps-4 whitespace-normal sm:ps-5">
                  {text(method.name)}
                </Th>
                <Td>
                  <BarCell
                    share={method.falseAlarmsPerMonth / most}
                    text={ours ? <Mark>{rate}</Mark> : rate}
                    strong={ours}
                    mark={alarms.promisedPerMonth / most}
                  />
                </Td>
                <Td end>{t('alarms.share', { part: method.caught, all: alarms.thefts })}</Td>
                <Td end className="pe-4 sm:pe-5">
                  {format.hours(method.medianHours)}
                </Td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </Card>
  );
}

function Thefts({ alarms }: { alarms: Alarms }) {
  const t = useTranslations('accuracy.alarms');
  const format = useFormat();
  return (
    <Card>
      <CardHeader title={t('thefts')} />
      <Table label={t('thefts')} wrapClassName="max-h-80">
        <thead className="sticky top-0 bg-card">
          <tr>
            <Th className="ps-4 sm:ps-5">{t('key')}</Th>
            <Th>{t('began')}</Th>
            <Th end className="pe-4 sm:pe-5">
              {t('after')}
            </Th>
          </tr>
        </thead>
        <tbody>
          {alarms.cases.map((theft) => (
            <tr key={`${theft.credential}-${theft.startedAt}`} data-theft>
              <Th scope="row" className="ps-4 whitespace-normal sm:ps-5">
                {theft.credential}
                {theft.byLeak ? (
                  <span className="block text-xs font-normal text-muted-foreground">
                    {t('byLeak')}
                  </span>
                ) : null}
              </Th>
              <Td className="whitespace-nowrap">{format.dateTime(theft.startedAt)}</Td>
              <Td end className="pe-4 sm:pe-5">
                {theft.hours === null ? (
                  <Stamp tone="alarm">{t('not')}</Stamp>
                ) : (
                  format.hours(Math.max(theft.hours, MINUTE))
                )}
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </Card>
  );
}

export function AlarmReport({ alarms }: { alarms: Alarms }) {
  const t = useTranslations('accuracy.alarms');
  return (
    <Question number={2} title={t('title')} body={t('body', { count: alarms.thefts })}>
      <Methods alarms={alarms} />
      <Thefts alarms={alarms} />
    </Question>
  );
}
