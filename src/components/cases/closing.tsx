'use client';

import { useTranslations } from 'next-intl';
import type { ComponentProps } from 'react';
import { ConfirmButton } from '@/components/confirm';
import type { Button } from '@/components/ui/button';
import type { Case } from '@/lib/api/types';
import { useWorkspace } from '@/lib/workspace';
import { type Closing, closingsOf } from './phase';
import { useCaseAction } from './use-case-action';

/** What a person says with it. For a leak that a stranger used, a false alarm means both at once. */
const bodyOf = (item: Case, reason: Closing) => {
  if (reason === 'handled') return 'handledBody';
  if (item.kind === 'stranger') return 'notAStrangerBody';
  return item.alarmAt ? 'neitherBody' : 'notASecretBody';
};

/** Closes the case after asking once. Says what that means for the key. */
export function CloseButton({
  item,
  reason,
  ...props
}: { item: Case; reason: Closing } & Pick<ComponentProps<typeof Button>, 'variant' | 'size'>) {
  const t = useTranslations('cases');
  const close = useCaseAction<{ reason: Closing }>(item.id, 'close');
  const name = t(reason === 'false_alarm' ? 'falseAlarm' : 'handled');
  return (
    <ConfirmButton
      size="sm"
      action={`close-${reason}`}
      title={t('close')}
      body={t(bodyOf(item, reason))}
      confirm={name}
      onConfirm={() => close.mutateAsync({ reason })}
      {...props}
    >
      {name}
    </ConfirmButton>
  );
}

/** The last lines of an open case. */
export function CloseCase({ item }: { item: Case }) {
  const t = useTranslations('cases');
  const { canEdit, workspace } = useWorkspace();
  const reasons = closingsOf(item, canEdit, workspace.isSimulated);
  if (!reasons.length) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t px-4 py-4 sm:px-5">
      <div className="min-w-0 flex-1 basis-64">
        <h3 className="text-sm font-bold">{t('close')}</h3>
        <p className="text-sm text-pretty text-muted-foreground">
          {t(reasons.includes('handled') ? 'closeNote' : 'closeItself')}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {reasons.map((reason) => (
          <CloseButton key={reason} item={item} reason={reason} />
        ))}
      </div>
    </div>
  );
}
