'use client';

import { isServer, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider, useTheme } from 'next-themes';
import { Direction } from 'radix-ui';
import { type CSSProperties, type ReactNode, useState } from 'react';
import { Toaster } from 'sonner';
import { ApiError } from './api/client';
import { AuthProvider } from './auth/auth-provider';

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        // Client errors (404, 403, validation) will not fix themselves.
        retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 2,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;
const getQueryClient = () =>
  isServer ? makeQueryClient() : (browserQueryClient ??= makeQueryClient());

/**
 * The theme is set by a script in the page that the server sends, before anything is painted. When
 * the language changes the browser renders that script again, where it never runs, and React warns
 * about it. Marked as data there, it stays quiet.
 */
const themeScript = isServer ? undefined : { type: 'application/json' };

export function Providers({ children, dir }: { children: ReactNode; dir: 'ltr' | 'rtl' }) {
  const [queryClient] = useState(getQueryClient);
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      disableTransitionOnChange
      scriptProps={themeScript}
    >
      <QueryClientProvider client={queryClient}>
        {/* Without it Radix puts dir="ltr" on tabs and menus, and on everything inside them. */}
        <Direction.Provider dir={dir}>
          <AuthProvider>{children}</AuthProvider>
        </Direction.Provider>
        <Toasts dir={dir} />
      </QueryClientProvider>
    </ThemeProvider>
  );
}

/** The library brings round corners and colours of its own; these are the ones of the app. */
const TOAST_STYLE = {
  '--normal-bg': 'var(--popover)',
  '--normal-text': 'var(--popover-foreground)',
  '--normal-border': 'var(--foreground)',
  '--border-radius': 'var(--radius)',
  fontFamily: 'inherit',
} as CSSProperties;

function Toasts({ dir }: { dir: 'ltr' | 'rtl' }) {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      theme={resolvedTheme === 'dark' ? 'dark' : 'light'}
      position={dir === 'rtl' ? 'bottom-left' : 'bottom-right'}
      dir={dir}
      style={TOAST_STYLE}
      closeButton
      toastOptions={{
        classNames: {
          title: 'font-bold',
          description: 'text-muted-foreground!',
          closeButton: 'rounded-md!',
        },
      }}
    />
  );
}
