'use client';

import { Loader2Icon, VenetianMaskIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { api } from '@/lib/api/client';
import type { Attack, Scenario } from '@/lib/api/types';
import { useProblem } from '@/lib/errors';
import { useScenarios, useWsMutation } from '@/lib/queries';
import { useText } from '@/lib/text';
import { cn } from '@/lib/utils';
import { watchKey } from '@/lib/watched';
import { useWorkspace } from '@/lib/workspace';

/**
 * Sets a simulated thief on the demo company, so a visitor can watch the alarm work. Real
 * workspaces and viewers do not have it.
 */
export function AttackMenu({ className }: { className?: string }) {
  const t = useTranslations('attack');
  const t2 = useText();
  const problem = useProblem();
  const { workspaceId, workspace, canEdit } = useWorkspace();
  const allowed = workspace.isSimulated && canEdit;
  const scenarios = useScenarios(allowed);
  const attack = useWsMutation((scenario: Scenario) =>
    api<Attack>(`/workspaces/${workspaceId}/demo/attack`, {
      method: 'POST',
      body: { scenario: scenario.key },
    }),
  );
  if (!allowed) return null;
  const start = (scenario: Scenario) =>
    attack.mutate(scenario, {
      onSuccess: (started) => {
        watchKey(started.credential);
        toast(t('started'), { description: t2(started.text), duration: 10_000 });
      },
      onError: (error) => toast.error(problem(error)),
    });
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="alarm"
          className={className}
          data-menu="attack"
          disabled={attack.isPending || !scenarios.data}
        >
          {attack.isPending ? (
            <Loader2Icon className="animate-spin" aria-hidden />
          ) : (
            <VenetianMaskIcon aria-hidden />
          )}
          {t('start')}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 max-w-[calc(100vw-1rem)]">
        <DropdownMenuLabel className="text-xs text-pretty text-muted-foreground">
          {t('hint')}
        </DropdownMenuLabel>
        {scenarios.data?.map((scenario) => (
          <div key={scenario.key}>
            <DropdownMenuSeparator className="my-0" />
            <DropdownMenuItem
              data-attack={scenario.key}
              className="group grid gap-0.5 py-2.5"
              onSelect={() => start(scenario)}
            >
              <span className="font-semibold">{t2(scenario.title)}</span>
              <span
                className={cn(
                  'text-xs text-pretty text-muted-foreground',
                  'group-focus:text-background/80',
                )}
              >
                {t2(scenario.detail)}
              </span>
            </DropdownMenuItem>
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
