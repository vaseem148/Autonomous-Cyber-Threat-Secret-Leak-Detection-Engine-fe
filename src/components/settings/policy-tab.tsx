'use client';

import { useTranslations } from 'next-intl';
import { type FormEvent, type ReactNode, useId, useState } from 'react';
import { toast } from 'sonner';
import { Locked, Problem, QueryView } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label, Switch } from '@/components/ui/label';
import { api } from '@/lib/api/client';
import type { Policy } from '@/lib/api/types';
import { useWs, useWsMutation } from '@/lib/queries';
import { useFormat } from '@/lib/use-format';
import { useWorkspace } from '@/lib/workspace';
import { useMayChange } from './may-change';

/** The limits that people set. No model ever changes them. */
export function PolicyTab() {
  const policy = useWs<Policy>('policy', '/policy');
  return (
    <QueryView query={policy}>
      {/* A saved policy starts a new form, so "nothing changed" is true again. */}
      {(saved) => <PolicyForm key={JSON.stringify(saved)} saved={saved} />}
    </QueryView>
  );
}

const NUMBERS = {
  maxDowntimeCost: { min: 0, max: 10_000_000, step: 'any' },
  falseAlarmsPerMonth: { min: 0.1, max: 10, step: 'any' },
  leakThreshold: { min: 20, max: 95, step: 1 },
} as const;
type NumberKey = keyof typeof NUMBERS;

/** The API stores the threshold as a fraction, people read it as percent. */
const shown = (policy: Policy): Record<NumberKey, string> => ({
  maxDowntimeCost: String(policy.maxDowntimeCost),
  falseAlarmsPerMonth: String(policy.falseAlarmsPerMonth),
  leakThreshold: String(Math.round(policy.leakThreshold * 100)),
});

function PolicyForm({ saved }: { saved: Policy }) {
  const t = useTranslations('settings.policy');
  const format = useFormat();
  const { workspace, workspaceId } = useWorkspace();
  const { allowed, reason } = useMayChange();
  const [alone, setAlone] = useState({ rotate: saved.rotateAlone, revoke: saved.revokeAlone });
  const [fields, setFields] = useState(() => shown(saved));
  // The toast belongs to the request: a saved policy starts a new form and ends this one.
  const save = useWsMutation(async (body: Policy) => {
    await api<Policy>(`/workspaces/${workspaceId}/policy`, { method: 'PUT', body });
    toast.success(t('saved'));
  });

  const before = shown(saved);
  const changed =
    alone.rotate !== saved.rotateAlone ||
    alone.revoke !== saved.revokeAlone ||
    (Object.keys(NUMBERS) as NumberKey[]).some(
      (key) => Number(fields[key]) !== Number(before[key]),
    );

  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate({
      rotateAlone: alone.rotate,
      revokeAlone: alone.revoke,
      maxDowntimeCost: Number(fields.maxDowntimeCost),
      falseAlarmsPerMonth: Number(fields.falseAlarmsPerMonth),
      leakThreshold: Number(fields.leakThreshold) / 100,
    });
  };

  const field = (key: NumberKey, unit: string) => (
    <NumberRow
      title={t(`${key}.title`)}
      note={t(`${key}.note`)}
      unit={unit}
      value={fields[key]}
      onChange={(value) => setFields((current) => ({ ...current, [key]: value }))}
      {...NUMBERS[key]}
    />
  );

  return (
    <form onSubmit={submit} data-form="policy">
      <fieldset disabled={!allowed} className="grid grid-cols-1 gap-5">
        <Card>
          <CardHeader title={t('aloneTitle')} note={t('aloneNote')} />
          <CardContent className="divide-y">
            <SwitchRow
              title={t('rotateAlone.title')}
              note={t('rotateAlone.note')}
              checked={alone.rotate}
              disabled={!allowed}
              onChange={(rotate) => setAlone((current) => ({ ...current, rotate }))}
            />
            <SwitchRow
              title={t('revokeAlone.title')}
              note={t('revokeAlone.note')}
              checked={alone.revoke}
              disabled={!allowed}
              onChange={(revoke) => setAlone((current) => ({ ...current, revoke }))}
            />
            {field('maxDowntimeCost', workspace.currency)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader title={t('strictTitle')} note={t('strictNote')} />
          <CardContent className="divide-y">
            {field('falseAlarmsPerMonth', t('falseAlarmsPerMonth.unit'))}
            {field('leakThreshold', '%')}
          </CardContent>
        </Card>
      </fieldset>
      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
        {allowed ? (
          <>
            <Button type="submit" disabled={!changed || save.isPending} data-action="save-policy">
              {t('save')}
            </Button>
            <p className="text-sm text-muted-foreground" role="status">
              {changed
                ? t('unsaved')
                : t('asItIs', { count: format.number(saved.falseAlarmsPerMonth, 1) })}
            </p>
            <Problem error={save.error} />
          </>
        ) : (
          <Locked>{reason}</Locked>
        )}
      </div>
    </form>
  );
}

function Row({
  id,
  title,
  note,
  children,
}: {
  id: string;
  title: string;
  note: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-4 first:pt-0 last:pb-0">
      <div className="min-w-0 flex-1 basis-72">
        <Label htmlFor={id}>{title}</Label>
        <p id={`${id}-note`} className="mt-0.5 max-w-2xl text-sm text-pretty text-muted-foreground">
          {note}
        </p>
      </div>
      {children}
    </div>
  );
}

function SwitchRow({
  title,
  note,
  checked,
  disabled,
  onChange,
}: {
  title: string;
  note: string;
  checked: boolean;
  disabled: boolean;
  onChange: (on: boolean) => void;
}) {
  const id = useId();
  return (
    <Row id={id} title={title} note={note}>
      <Switch
        id={id}
        aria-describedby={`${id}-note`}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
      />
    </Row>
  );
}

function NumberRow({
  title,
  note,
  unit,
  value,
  onChange,
  ...limits
}: {
  title: string;
  note: string;
  unit: string;
  value: string;
  onChange: (value: string) => void;
  min: number;
  max: number;
  step: number | 'any';
}) {
  const id = useId();
  return (
    <Row id={id} title={title} note={note}>
      <div className="flex items-center gap-2">
        <Input
          id={id}
          type="number"
          inputMode="decimal"
          required
          aria-describedby={`${id}-note`}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-28 text-end tabular"
          {...limits}
        />
        <span className="w-14 text-sm text-muted-foreground">{unit}</span>
      </div>
    </Row>
  );
}
