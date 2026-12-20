import type { ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import { LocaleSwitcher, ThemeToggle } from './controls';
import { Logo } from './logo';

/** Top of the pages that need no account. */
export function PublicHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="border-b">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/">
          <Logo />
        </Link>
        <div className="flex items-center gap-1">
          <LocaleSwitcher />
          <ThemeToggle />
          {children}
        </div>
      </div>
    </header>
  );
}
