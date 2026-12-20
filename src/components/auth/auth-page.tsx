'use client';

import { type ReactNode, useEffect } from 'react';
import { PublicHeader } from '@/components/layout/public-header';
import { useRouter } from '@/i18n/navigation';
import { useAuth } from '@/lib/auth/auth-provider';
import { nextPath } from '@/lib/auth/next-path';

/**
 * The two halves of /login and /register. A visitor with an open session goes straight in, and so
 * does everybody who has just signed in.
 */
export function AuthPage({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const router = useRouter();
  const signedIn = auth.status === 'authenticated';
  useEffect(() => {
    if (signedIn) router.replace(nextPath(window.location.search) ?? '/live');
  }, [signedIn, router]);

  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader />
      <main className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 content-center items-start gap-x-16 gap-y-12 px-4 py-10 sm:px-6 lg:grid-cols-[1.1fr_1fr]">
        {children}
      </main>
    </div>
  );
}
