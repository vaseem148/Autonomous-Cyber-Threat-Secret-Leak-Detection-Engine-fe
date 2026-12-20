'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { KeyRoundIcon, PlusIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type FormEvent, type ReactNode, useId, useState } from 'react';
import { toast } from 'sonner';
import { Command } from '@/components/command';
import { ConfirmButton } from '@/components/confirm';
import { EmptyState, Locked, Problem, QueryView } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { api } from '@/lib/api/client';
import type { ApiKey, KeyCreated } from '@/lib/api/types';
import { SITE_URL } from '@/lib/config';
import { useWs, useWsMutation, wsKey } from '@/lib/queries';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/lib/workspace';
import { useMayChange } from './may-change';

export function KeysTab() {
  const t = useTranslations('settings.keys');
  const { isOwner } = useWorkspace();
  const { allowed, reason } = useMayChange();
  const keys = useWs<ApiKey[]>('keys', '/keys', { enabled: isOwner });
  return (
    <>
      <Card>
        <CardHeader title={t('title')} note={t('note')} actions={allowed ? <CreateKey /> : null} />
        <CardContent>
          {isOwner ? (
            <QueryView query={keys}>
              {(list) =>
                list.length ? (
                  <ul className="divide-y">
                    {list.map((key) => (
                      <KeyRow key={key.id} item={key} />
                    ))}
                  </ul>
                ) : allowed ? (
                  <EmptyState icon={KeyRoundIcon} title={t('empty')} body={t('emptyBody')} />
                ) : null
              }
            </QueryView>
          ) : null}
          {allowed ? null : <Locked>{reason}</Locked>}
        </CardContent>
      </Card>
      <Programs />
    </>
  );
}

function KeyRow({ item }: { item: ApiKey }) {
  const t = useTranslations('settings.keys');
  const format = useFormat();
  const { allowed } = useMayChange();
  const revoke = useWsMutation(async () => {
    await api(`/keys/${item.id}`, { method: 'DELETE' });
    toast.success(t('revokedToast', { name: item.name }));
  }, ['keys', 'audit']);
  return (
    <li
      data-key={item.revokedAt ? 'revoked' : 'active'}
      className="flex flex-wrap items-center gap-x-4 gap-y-2.5 py-3.5 first:pt-0 last:pb-0"
    >
      <div className="min-w-0 flex-1 basis-56">
        <p
          className={cn(
            'truncate text-sm font-semibold',
            item.revokedAt && 'text-muted-foreground line-through',
          )}
        >
          <bdi>{item.name}</bdi>
        </p>
        <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
          <bdi dir="ltr" className="font-mono">
            kashif_…{item.last4}
          </bdi>
          <span>{t('created', { date: format.dateYear(item.createdAt) })}</span>
          <span>
            {item.revokedAt
              ? t('revokedOn', { date: format.dateYear(item.revokedAt) })
              : item.lastUsedAt
                ? t('lastUsed', { when: format.dateTime(item.lastUsedAt) })
                : t('never')}
          </span>
        </p>
      </div>
      {allowed && !item.revokedAt ? (
        <ConfirmButton
          action="revoke-key"
          size="sm"
          confirmVariant="alarm"
          title={t('revokeTitle', { name: item.name })}
          body={<p>{t('revokeBody')}</p>}
          confirm={t('revoke')}
          onConfirm={() => revoke.mutateAsync(undefined)}
        >
          {t('revoke')}
        </ConfirmButton>
      ) : null}
    </li>
  );
}

function CreateKey() {
  const t = useTranslations('settings.keys');
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" data-action="create-key">
          <PlusIcon aria-hidden />
          {t('create')}
        </Button>
      </DialogTrigger>
      {/* A click beside the dialog must not throw away a key that is shown only once. */}
      <DialogContent onInteractOutside={(event) => event.preventDefault()}>
        <NewKey onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

/** Lives only while the dialog is open, so the key is gone from memory when it closes. */
function NewKey({ onDone }: { onDone: () => void }) {
  const t = useTranslations('settings.keys');
  const tc = useTranslations('common');
  const id = useId();
  const queryClient = useQueryClient();
  const { workspaceId } = useWorkspace();
  const [name, setName] = useState('');
  const create = useMutation({
    mutationFn: () =>
      api<KeyCreated>(`/workspaces/${workspaceId}/keys`, {
        method: 'POST',
        body: { name: name.trim() },
      }),
    onSuccess: () =>
      Promise.all(
        ['keys', 'audit'].map((what) =>
          queryClient.invalidateQueries({ queryKey: wsKey(workspaceId, what) }),
        ),
      ),
    gcTime: 0,
  });

  if (create.data) {
    return (
      <>
        <DialogHeader>
          <DialogTitle>{t('ready')}</DialogTitle>
          <DialogDescription>{t('readyBody')}</DialogDescription>
        </DialogHeader>
        <div data-created-key>
          <Command>{create.data.key}</Command>
        </div>
        <DialogFooter>
          <Button onClick={onDone} data-action="key-done">
            {t('stored')}
          </Button>
        </DialogFooter>
      </>
    );
  }
  return (
    <form
      className="grid grid-cols-1 gap-4"
      data-form="key"
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        create.mutate();
      }}
    >
      <DialogHeader>
        <DialogTitle>{t('create')}</DialogTitle>
        <DialogDescription>{t('createNote')}</DialogDescription>
      </DialogHeader>
      <Field label={t('name')} htmlFor={id} hint={t('nameHint')}>
        <Input
          id={id}
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          minLength={2}
          maxLength={80}
          dir="auto"
          autoComplete="off"
        />
      </Field>
      <Problem error={create.error} />
      <DialogFooter>
        <Button variant="ghost" onClick={onDone}>
          {tc('cancel')}
        </Button>
        <Button type="submit" disabled={create.isPending} data-action="create-key-confirm">
          {t('submit')}
        </Button>
      </DialogFooter>
    </form>
  );
}

/** One hour of one user of one key, as a program sends it. The hour has to be over. */
const usageCommand = (hour: Date) => `curl -X POST ${SITE_URL}/api/usage \\
  -H "Authorization: Bearer $KASHIF_KEY" -H "Content-Type: application/json" \\
  -d '{"rows": [{"fingerprint": "9f2c41d07be85a3364c1d2e8a07b95f3", "name": "Payments",
       "rule": "aws_access_key", "hour": "${hour.toISOString().slice(0, 13)}:00:00Z", "actor": "checkout",
       "network": "10.4.0.0/16", "networkKind": "cloud", "country": "AE",
       "calls": 1840, "denied": 2, "mb": 12.5}]}'`;
const HOUR = 3_600_000;

function Programs() {
  const t = useTranslations('settings.keys');
  const [usage] = useState(() => usageCommand(new Date(Date.now() - HOUR)));
  const steps: { title: string; body: ReactNode; command: string }[] = [
    {
      title: t('scanTitle'),
      body: t('scanBody'),
      command: `curl -O ${SITE_URL}/api/cli/kashif.py\npython kashif.py scan . --upload ${SITE_URL} --key "$KASHIF_KEY"`,
    },
    { title: t('usageTitle'), body: t('usageBody'), command: usage },
  ];
  return (
    <Card>
      <CardHeader title={t('programs')} note={t('programsNote')} />
      <CardContent className="grid grid-cols-1 gap-6">
        {steps.map(({ title, body, command }) => (
          <div key={title} className="min-w-0">
            <h3 className="text-sm font-semibold">{title}</h3>
            <p className="mt-0.5 mb-2.5 max-w-3xl text-sm text-pretty text-muted-foreground">
              {body}
            </p>
            <Command>{command}</Command>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
