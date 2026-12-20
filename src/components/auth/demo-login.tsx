'use client';

import { ArrowRightIcon, Loader2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { useRouter } from '@/i18n/navigation';
import { useAuth } from '@/lib/auth/auth-provider';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '@/lib/config';
import { useProblem } from '@/lib/errors';
import { cn } from '@/lib/utils';

/**
 * One button per demo role, the one to start with first. `next` is the page to open afterwards; the
 * login page needs none, because it leaves by itself once there is a session.
 */
export function DemoLogin({ next, className }: { next?: string; className?: string }) {
  const t = useTranslations('demo');
  const { login } = useAuth();
  const router = useRouter();
  const problem = useProblem();
  const [pending, setPending] = useState<string | null>(null);

  async function signIn(key: string, email: string) {
    setPending(key);
    try {
      await login(email, DEMO_PASSWORD);
      if (next) router.push(next);
    } catch (error) {
      toast.error(problem(error));
      setPending(null);
    }
  }

  return (
    <div className={cn('grid grid-cols-1 rounded-md border border-foreground', className)}>
      {DEMO_ACCOUNTS.map(({ key, email }, index) => {
        const first = index === 0;
        const Icon = pending === key ? Loader2Icon : ArrowRightIcon;
        return (
          <button
            key={key}
            data-demo={key}
            type="button"
            disabled={pending !== null}
            onClick={() => void signIn(key, email)}
            className={cn(
              'group flex cursor-pointer items-center gap-4 px-4 py-3.5 text-start transition-colors disabled:cursor-wait',
              first
                ? 'bg-bar text-background'
                : 'border-t border-foreground bg-card hover:bg-bar hover:text-background',
            )}
          >
            <span className="min-w-0 flex-1">
              <span className="block text-base font-bold">{t(`${key}.title`)}</span>
              <span
                className={cn(
                  'block text-sm text-pretty',
                  first
                    ? 'text-background/80'
                    : 'text-muted-foreground group-hover:text-background/80',
                )}
              >
                {t(`${key}.body`)}
              </span>
            </span>
            <Icon
              className={cn(
                'size-4 shrink-0',
                pending === key ? 'animate-spin' : 'rtl:-scale-x-100',
              )}
              aria-hidden
            />
          </button>
        );
      })}
    </div>
  );
}
