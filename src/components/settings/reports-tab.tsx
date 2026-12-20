'use client';

import { useMutation } from '@tanstack/react-query';
import { SendIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type FormEvent, useId, useState } from 'react';
import { toast } from 'sonner';
import { Command } from '@/components/command';
import { Stamp } from '@/components/stamp';
import { Locked, Problem, QueryView } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { api } from '@/lib/api/client';
import type { Webhook, WebhookSaved, WebhookTest } from '@/lib/api/types';
import { useWs, useWsMutation } from '@/lib/queries';
import { useWorkspace } from '@/lib/workspace';
import { useMayChange } from './may-change';

/** An address of the company that hears about every case. */
export function ReportsTab() {
  const t = useTranslations('settings.reports');
  const { isOwner } = useWorkspace();
  const { reason } = useMayChange();
  const webhook = useWs<Webhook>('webhook', '/webhook', { enabled: isOwner });
  return (
    <>
      <Card>
        <CardHeader title={t('title')} note={t('note')} />
        <CardContent>
          {isOwner ? (
            <QueryView query={webhook}>{(saved) => <Address saved={saved.url} />}</QueryView>
          ) : (
            <Locked>{reason}</Locked>
          )}
        </CardContent>
      </Card>
      <Checking />
    </>
  );
}

function Address({ saved }: { saved: string | null }) {
  const t = useTranslations('settings.reports');
  const id = useId();
  const { workspaceId } = useWorkspace();
  const { allowed, reason } = useMayChange();
  const [url, setUrl] = useState(saved ?? '');
  const path = `/workspaces/${workspaceId}/webhook`;
  const save = useWsMutation(
    (next: string | null) => api<WebhookSaved>(path, { method: 'PUT', body: { url: next } }),
    ['webhook', 'audit'],
  );
  const test = useMutation({
    mutationFn: () => api<WebhookTest>(`${path}/test`, { method: 'POST' }),
  });
  const next = url.trim() || null;
  const secret = save.data?.secret;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    test.reset();
    save.mutate(next, { onSuccess: () => toast.success(next ? t('saved') : t('stopped')) });
  };

  return (
    <form onSubmit={submit} data-form="webhook" className="grid grid-cols-1 gap-4">
      <Field label={t('address')} htmlFor={id} hint={t('addressHint')}>
        <Input
          id={id}
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          disabled={!allowed}
          inputMode="url"
          maxLength={500}
          placeholder="https://"
          dir="ltr"
          autoComplete="off"
        />
      </Field>
      {allowed ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="submit"
            disabled={next === saved || save.isPending}
            data-action="save-webhook"
          >
            {next || !saved ? t('save') : t('stop')}
          </Button>
          <Button
            variant="outline"
            disabled={!saved || next !== saved || test.isPending}
            onClick={() => test.mutate()}
            data-action="test-webhook"
          >
            <SendIcon aria-hidden className="rtl:-scale-x-100" />
            {t('test')}
          </Button>
        </div>
      ) : (
        <Locked>{reason}</Locked>
      )}
      <Problem error={save.error ?? test.error} />
      {secret && saved ? (
        <div className="rounded-md border border-foreground p-4" data-secret-once>
          <p className="text-sm font-semibold">{t('secret')}</p>
          <p className="mt-0.5 mb-2.5 text-sm text-muted-foreground">{t('secretBody')}</p>
          <Command>{secret}</Command>
        </div>
      ) : null}
      {test.data ? (
        <p role="status" className="flex flex-wrap items-center gap-3 text-sm" data-test-result>
          <Stamp tone={test.data.ok ? 'safe' : 'alarm'}>
            {test.data.ok ? t('arrived') : t('failed')}
          </Stamp>
          {test.data.status === null
            ? t('noAnswer')
            : t('answered', { status: String(test.data.status) })}
        </p>
      ) : null}
    </form>
  );
}

const EVENTS = [
  'case.opened',
  'case.alarm',
  'case.waiting',
  'action.requested',
  'case.closed',
] as const;

const CHECK = `import hashlib, hmac, time

def from_kashif(body: bytes, header: str, secret: str) -> bool:
    moment, signature = (part.split("=", 1)[1] for part in header.split(","))
    expected = hmac.new(secret.encode(), f"{moment}.".encode() + body, hashlib.sha256)
    fresh = abs(time.time() - int(moment)) < 300
    return fresh and hmac.compare_digest(expected.hexdigest(), signature)`;

function Checking() {
  const t = useTranslations('settings.reports');
  return (
    <Card>
      <CardHeader title={t('events')} note={t('eventsNote')} />
      <CardContent className="grid grid-cols-1 gap-6">
        <dl className="divide-y">
          {EVENTS.map((event) => (
            <div key={event} className="grid gap-x-5 gap-y-0.5 py-2 sm:grid-cols-[11rem_1fr]">
              <dt className="font-mono text-xs leading-5" dir="ltr">
                <span className="rtl:block rtl:text-end">{event}</span>
              </dt>
              <dd className="text-sm text-muted-foreground">
                {t(`event.${event.replace('.', '-') as 'case-opened'}`)}
              </dd>
            </div>
          ))}
        </dl>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold">{t('check')}</h3>
          <p className="mt-0.5 mb-2.5 max-w-3xl text-sm text-pretty text-muted-foreground">
            {t('checkBody')}
          </p>
          <Command>{CHECK}</Command>
        </div>
      </CardContent>
    </Card>
  );
}
