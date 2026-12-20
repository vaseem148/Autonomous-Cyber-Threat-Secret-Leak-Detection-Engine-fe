'use client';

import { useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { Command } from '@/components/command';
import { Problem } from '@/components/states';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input, NativeSelect } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { api } from '@/lib/api/client';
import type { Decoy } from '@/lib/api/types';
import { useWsMutation } from '@/lib/queries';
import { useWorkspace } from '@/lib/workspace';

const KINDS = ['api', 'database', 'webhook'] as const satisfies readonly Decoy['kind'][];

/** Asks for a name and a place, and then shows the text that has to be left there. */
export function NewDecoy({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {/* Made anew each time it opens, so it never starts with the last decoy. */}
        <Steps />
      </DialogContent>
    </Dialog>
  );
}

function Steps() {
  const t = useTranslations('decoys');
  const tc = useTranslations('common');
  const { workspaceId } = useWorkspace();
  const [form, setForm] = useState<{ name: string; kind: Decoy['kind']; place: string }>({
    name: '',
    kind: 'api',
    place: '',
  });
  const set = (key: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));
  const create = useWsMutation(
    () => api<Decoy>(`/workspaces/${workspaceId}/decoys`, { method: 'POST', body: form }),
    ['decoys'],
  );
  const made = create.data;

  if (made) {
    return (
      <>
        <DialogHeader>
          <DialogTitle>{t('form.made')}</DialogTitle>
          <DialogDescription>{t('form.madeBody', { place: made.place })}</DialogDescription>
        </DialogHeader>
        <Command>{made.snippet}</Command>
        <DialogFooter>
          <DialogClose asChild>
            <Button data-action="decoy-done">{t('form.done')}</Button>
          </DialogClose>
        </DialogFooter>
      </>
    );
  }
  return (
    <>
      <DialogHeader>
        <DialogTitle>{t('add')}</DialogTitle>
        <DialogDescription>{t('form.body')}</DialogDescription>
      </DialogHeader>
      <form
        className="grid grid-cols-1 gap-4"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          create.mutate(undefined);
        }}
      >
        <Field label={t('form.name')} htmlFor="decoy-name" hint={t('form.nameHint')}>
          <Input
            id="decoy-name"
            required
            minLength={2}
            maxLength={120}
            autoComplete="off"
            value={form.name}
            onChange={set('name')}
          />
        </Field>
        <Field label={t('form.kind')} htmlFor="decoy-kind">
          <NativeSelect id="decoy-kind" value={form.kind} onChange={set('kind')}>
            {KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {t(`kinds.${kind}`)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label={t('form.place')} htmlFor="decoy-place" hint={t('form.placeHint')}>
          <Input
            id="decoy-place"
            required
            minLength={2}
            maxLength={200}
            autoComplete="off"
            value={form.place}
            onChange={set('place')}
          />
        </Field>
        <Problem error={create.error} />
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">{tc('cancel')}</Button>
          </DialogClose>
          <Button type="submit" data-action="make-decoy" disabled={create.isPending}>
            {t('form.submit')}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
