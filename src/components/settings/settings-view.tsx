'use client';

import { InfoIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { PageHeader } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Link } from '@/i18n/navigation';
import { useUrlState } from '@/lib/url-state';
import { useWorkspace } from '@/lib/workspace';
import { AuditTab } from './audit-tab';
import { CompanyTab } from './company-tab';
import { KeysTab } from './keys-tab';
import { PolicyTab } from './policy-tab';
import { ReportsTab } from './reports-tab';
import { TeamTab } from './team-tab';

const TABS = {
  policy: PolicyTab,
  team: TeamTab,
  keys: KeysTab,
  reports: ReportsTab,
  audit: AuditTab,
  company: CompanyTab,
} as const;
type Tab = keyof typeof TABS;
const NAMES = Object.keys(TABS) as Tab[];

export function SettingsView() {
  const t = useTranslations('settings');
  const { workspaceId } = useWorkspace();
  const { params, patch } = useUrlState();
  const open = NAMES.find((name) => name === params.get('tab')) ?? 'policy';

  // On a phone the tabs scroll sideways, so the open one has to be brought into view.
  const active = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    void active.current?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [open]);

  return (
    <>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      <DemoNote />
      <Tabs value={open} onValueChange={(tab) => patch({ tab, page: null }, 'push')}>
        <TabsList aria-label={t('menu')}>
          {NAMES.map((name) => (
            <TabsTrigger
              key={name}
              value={name}
              data-tab={name}
              ref={name === open ? active : undefined}
            >
              {t(`tab.${name}`)}
            </TabsTrigger>
          ))}
        </TabsList>
        {NAMES.map((name) => {
          const Content = TABS[name];
          return (
            <TabsContent key={name} value={name} className="grid grid-cols-1 gap-5">
              <Content key={workspaceId} />
            </TabsContent>
          );
        })}
      </Tabs>
    </>
  );
}

/** Everybody shares the demo, so nobody can change its settings. Said before they try. */
function DemoNote() {
  const t = useTranslations('settings');
  const { workspace } = useWorkspace();
  if (!workspace.isSimulated) return null;
  return (
    <div
      role="note"
      className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-2.5 rounded-md border border-foreground bg-card px-4 py-3 text-sm"
    >
      <p className="flex min-w-0 flex-1 basis-72 items-start gap-2.5 text-pretty">
        <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
        {t('demo')}
      </p>
      <Button asChild size="sm" variant="outline">
        <Link href="/register">{t('register')}</Link>
      </Button>
    </div>
  );
}
