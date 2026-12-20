import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Highlighter for the one number or phrase that matters in a block. Never two in one block. */
export function Mark({ children, className }: { children: ReactNode; className?: string }) {
  return <mark className={cn('highlight', className)}>{children}</mark>;
}
