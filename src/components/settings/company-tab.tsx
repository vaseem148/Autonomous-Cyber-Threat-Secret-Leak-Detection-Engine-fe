'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { type FormEvent, type ReactNode, useId, useState } from 'react';
import { toast } from 'sonner';
import { Locked, Problem } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { api } from '@/lib/api/client';
import type { Workspace } from '@/lib/api/types';
import { useWsMutation } from '@/lib/queries';
import { useFormat } from '@/lib/use-format';
import { useWorkspace } from '@/lib/workspace';
import { useMayChange } from './may-change';

export function CompanyTab() {
  const t = useTranslations('settings.company');
  const id = useId();
  const format = useFormat();
  const queryClient = useQueryClient();
  const { workspace, workspaceId } = useWorkspace();
  const { allowed, reason } = useMayChange();
  const [name, setName] = useState(workspace.name);
  const save = useWsMutation(
    (next: string) =>
      api<Workspace>(`/workspaces/${workspaceId}`, { method: 'PATCH', body: { name: next } }),
    ['workspace'],
  );
  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate(name.trim(), {
      onSuccess: () => {
        toast.success(t('saved'));
        // The name also stands in the menu with all companies.
        void queryClient.invalidateQueries({ queryKey: ['me'] });
      },
    });
  };
  const hours = workspace.utcOffsetMinutes / 60;
  const facts: { label: string; value: ReactNode }[] = [
    { label: t('currency'), value: workspace.currency },
    {
      label: t('timezone'),
      value: <bdi dir="ltr">{`UTC${hours < 0 ? '-' : '+'}${Math.abs(hours)}`}</bdi>,
    },
    {
      label: t('installed'),
      value: workspace.installedAt ? format.dateYear(workspace.installedAt) : t('notYet'),
    },
  ];
  return (
    <Card>
      <CardHeader title={t('title')} note={t('note')} />
      <CardContent className="grid grid-cols-1 gap-6">
        <form onSubmit={submit} data-form="company" className="grid max-w-lg grid-cols-1 gap-3">
          <Field label={t('name')} htmlFor={id}>
            <Input
              id={id}
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={!allowed}
              required
              minLength={2}
              maxLength={120}
              dir="auto"
            />
          </Field>
          {allowed ? (
            <Button
              type="submit"
              className="justify-self-start"
              disabled={save.isPending || name.trim() === workspace.name}
              data-action="save-company"
            >
              {t('save')}
            </Button>
          ) : (
            <Locked>{reason}</Locked>
          )}
          <Problem error={save.error} />
        </form>
        <dl className="max-w-lg">
          {facts.map(({ label, value }) => (
            <div
              key={label}
              className="flex items-baseline justify-between gap-4 border-t py-2.5 text-sm"
            >
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="text-end font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
