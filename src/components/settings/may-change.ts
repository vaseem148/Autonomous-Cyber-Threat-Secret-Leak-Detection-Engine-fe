'use client';

import { useTranslations } from 'next-intl';
import { useWorkspace } from '@/lib/workspace';

/** Settings belong to the owner, and those of the demo to nobody. The reason stands at the form. */
export function useMayChange(): { allowed: boolean; reason: string } {
  const t = useTranslations('settings');
  const tc = useTranslations('common');
  const { workspace, isOwner } = useWorkspace();
  return {
    allowed: isOwner && !workspace.isSimulated,
    reason: workspace.isSimulated ? t('demoLocked') : tc('ownerOnly'),
  };
}
