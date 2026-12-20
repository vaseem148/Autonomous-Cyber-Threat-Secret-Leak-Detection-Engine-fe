'use client';

import {
  ActivityIcon,
  CheckIcon,
  CrosshairIcon,
  FolderOpenIcon,
  KeyRoundIcon,
  LogOutIcon,
  type LucideIcon,
  MagnetIcon,
  MenuIcon,
  SettingsIcon,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, Suspense, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Stamp } from '@/components/stamp';
import { ErrorState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Dialog, DialogTitle, DialogTrigger, SheetContent } from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip } from '@/components/ui/tooltip';
import { getPathname, Link, usePathname, useRouter } from '@/i18n/navigation';
import { useAuth, useMe } from '@/lib/auth/auth-provider';
import { DemoClockProvider } from '@/lib/demo-clock';
import { initials } from '@/lib/format';
import { RealtimeProvider } from '@/lib/realtime';
import { cn } from '@/lib/utils';
import { selectWorkspace, useWorkspace, WorkspaceProvider } from '@/lib/workspace';
import { AttackMenu } from './attack-menu';
import { LiveIndicator, LocaleSwitcher, ThemeToggle } from './controls';
import { HeaderClock } from './demo-clock';
import { Logo, LogoMark } from './logo';

const NAV = [
  { href: '/live', key: 'live', icon: ActivityIcon },
  { href: '/secrets', key: 'secrets', icon: KeyRoundIcon },
  { href: '/cases', key: 'cases', icon: FolderOpenIcon },
  { href: '/decoys', key: 'decoys', icon: MagnetIcon },
  { href: '/accuracy', key: 'accuracy', icon: CrosshairIcon },
  { href: '/settings', key: 'settings', icon: SettingsIcon },
] as const satisfies readonly { href: string; key: string; icon: LucideIcon }[];

const isOn = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/** Sends signed-out visitors to /login?next=..., renders children once signed in. */
function AuthGuard({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    if (auth.status === 'anonymous') {
      router.replace(`/login?next=${encodeURIComponent(pathname + window.location.search)}`);
    }
  }, [auth.status, router, pathname]);
  if (auth.status === 'unreachable') {
    return (
      <div className="mx-auto max-w-lg px-4 py-20">
        <ErrorState onRetry={auth.retry} />
      </div>
    );
  }
  return auth.status === 'authenticated' ? <>{children}</> : <ShellSkeleton />;
}

/** Same geometry as the real shell, so nothing jumps when the data arrives. */
function ShellSkeleton() {
  return (
    <div className="min-h-dvh lg:ps-56" aria-busy="true">
      <div className="fixed inset-y-0 start-0 hidden w-56 border-e bg-card px-3 py-4 lg:block">
        <div className="px-2.5">
          <Logo />
        </div>
        <div className="mt-8 space-y-2">
          {NAV.map((item) => (
            <Skeleton key={item.key} className="h-8" />
          ))}
        </div>
      </div>
      <div className="h-14 border-b" />
      <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        <Skeleton className="h-8 w-56" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    </div>
  );
}

/** The open page is covered by a bar, like everything else that is chosen. */
function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations('nav');
  const pathname = usePathname();
  return (
    <nav className="grid gap-px" aria-label={t('label')}>
      {NAV.map(({ href, key, icon: Icon }) => {
        const active = isOn(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex h-10 items-center gap-2.5 rounded-md px-2.5 text-sm font-medium transition-colors',
              active ? 'bg-bar font-semibold text-background' : 'hover:bg-secondary',
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            {t(key)}
          </Link>
        );
      })}
    </nav>
  );
}

function UserMenu() {
  const t = useTranslations();
  const { user, logout } = useAuth();
  const { workspace, workspaceId, role } = useWorkspace();
  const me = useMe();
  const locale = useLocale();
  if (!user) return null;
  const others = me.data?.workspaces ?? [];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-menu="user"
          className="ms-1 grid size-9 shrink-0 cursor-pointer place-items-center rounded-md border border-input bg-card text-xs font-bold hover:bg-secondary pointer-coarse:size-10"
          aria-label={t('shell.user', { name: user.name })}
        >
          {initials(user.name)}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>
          <span className="block font-semibold">{user.name}</span>
          <span className="block truncate text-xs text-muted-foreground" dir="ltr">
            {user.email}
          </span>
          <span className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
            <Stamp>{t(`roles.${role}`)}</Stamp>
            <span className="truncate" dir="auto">
              {workspace.name}
            </span>
          </span>
        </DropdownMenuLabel>
        {others.length > 1 ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="pb-0.5 caps text-muted-foreground">
              {t('shell.switchCompany')}
            </DropdownMenuLabel>
            {others.map((item) => (
              <DropdownMenuItem
                key={item.workspaceId}
                onSelect={() => selectWorkspace(item.workspaceId)}
              >
                <span className="truncate" dir="auto">
                  {item.workspaceName}
                </span>
                {item.workspaceId === workspaceId ? (
                  <CheckIcon className="ms-auto" aria-hidden />
                ) : null}
              </DropdownMenuItem>
            ))}
          </>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          data-action="sign-out"
          onSelect={() => {
            logout(getPathname({ href: '/', locale })).catch(() => toast.error(t('common.failed')));
          }}
        >
          <LogOutIcon className="rtl:-scale-x-100" aria-hidden />
          {t('common.signOut')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Nobody should take the demo company for a real one. */
function SimulatedStamp({ className }: { className?: string }) {
  const t = useTranslations('shell');
  const { workspace } = useWorkspace();
  if (!workspace.isSimulated) return null;
  return (
    <Tooltip content={t('simulatedHint')}>
      <Stamp tone="quiet" data-badge="simulated" className={className} tabIndex={0}>
        {t('simulated')}
      </Stamp>
    </Tooltip>
  );
}

function MobileNav() {
  const t = useTranslations('nav');
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="-ms-1.5 lg:hidden"
          aria-label={t('open')}
          data-menu="nav"
        >
          <MenuIcon aria-hidden />
        </Button>
      </DialogTrigger>
      <SheetContent
        side="start"
        className="max-w-72 scrollbar-thin gap-6 overflow-y-auto p-4"
        aria-describedby={undefined}
      >
        <DialogTitle asChild>
          <span className="px-2.5">
            <Logo />
          </span>
        </DialogTitle>
        <NavLinks onNavigate={() => setOpen(false)} />
        <div className="mt-auto flex items-center justify-between border-t pt-3">
          <LiveIndicator className="px-1" />
          <span className="flex items-center">
            <LocaleSwitcher />
            <ThemeToggle />
          </span>
        </div>
      </SheetContent>
    </Dialog>
  );
}

function Header() {
  const t = useTranslations('nav');
  const { workspace } = useWorkspace();
  return (
    <header className="sticky top-0 z-20 border-b bg-background">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-4 sm:px-6">
        <MobileNav />
        <Link href="/live" className="hidden shrink-0 sm:block lg:hidden" aria-label={t('live')}>
          <LogoMark />
        </Link>
        <HeaderClock />
        <SimulatedStamp className="ms-1 hidden md:inline-flex" />
        <div className="ms-auto flex shrink-0 items-center gap-1">
          <LiveIndicator className="me-2 hidden xl:inline-flex" />
          <AttackMenu className="me-1 hidden md:inline-flex" />
          <LocaleSwitcher compact className="max-sm:hidden" />
          <ThemeToggle className="max-sm:hidden" />
          <UserMenu />
        </div>
      </div>
      {workspace.isSimulated ? (
        <div className="flex h-12 items-center justify-between gap-2 border-t px-4 sm:px-6 md:hidden">
          <SimulatedStamp />
          <AttackMenu />
        </div>
      ) : null}
    </header>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const t = useTranslations('nav');
  const { workspace } = useWorkspace();
  return (
    <div className="min-h-dvh lg:ps-56">
      <a
        href="#content"
        className="fixed start-3 top-3 z-50 -translate-y-20 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground focus:translate-y-0"
      >
        {t('skip')}
      </a>
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-56 scrollbar-thin flex-col gap-7 overflow-y-auto border-e bg-card px-3 py-4 lg:flex">
        <Link href="/live" className="w-fit px-2.5">
          <Logo />
        </Link>
        <NavLinks />
        <div className="mt-auto border-t px-2.5 pt-3">
          <p className="caps text-muted-foreground">{t('company')}</p>
          <p
            className="mt-0.5 w-fit max-w-full truncate text-sm font-semibold"
            dir="auto"
            title={workspace.name}
          >
            {workspace.name}
          </p>
        </div>
      </aside>
      <Header />
      <main id="content" className="mx-auto max-w-7xl px-4 pt-6 pb-16 sm:px-6 sm:pt-7">
        <Suspense>{children}</Suspense>
      </main>
    </div>
  );
}

function Connected({ children }: { children: ReactNode }) {
  const { workspaceId } = useWorkspace();
  return (
    <RealtimeProvider workspaceId={workspaceId} key={workspaceId}>
      <DemoClockProvider>
        <Suspense>
          <Shell>{children}</Shell>
        </Suspense>
      </DemoClockProvider>
    </RealtimeProvider>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <AuthGuard>
      <WorkspaceProvider fallback={<ShellSkeleton />}>
        <Connected>{children}</Connected>
      </WorkspaceProvider>
    </AuthGuard>
  );
}
