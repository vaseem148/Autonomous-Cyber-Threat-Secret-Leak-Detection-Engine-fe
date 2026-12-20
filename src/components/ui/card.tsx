import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** A section of the file: hairlines around it and one ink rule on top. */
export function Card({ className, ...props }: ComponentProps<'section'>) {
  return (
    <section
      data-slot="card"
      className={cn(
        'min-w-0 rounded-md border border-t-2 border-t-foreground bg-card text-card-foreground',
        className,
      )}
      {...props}
    />
  );
}

/** Title and note at the start, controls at the end. */
export function CardHeader({
  title,
  note,
  actions,
  className,
}: {
  title: ReactNode;
  note?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        'flex flex-wrap items-start justify-between gap-x-4 gap-y-2.5 px-4 pt-3.5 pb-3 sm:px-5',
        className,
      )}
    >
      <div className="min-w-0 flex-1 basis-56">
        <h2 className="text-base font-bold">{title}</h2>
        {note ? (
          <p className="mt-0.5 max-w-3xl text-sm text-pretty text-muted-foreground">{note}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex max-w-full min-w-0 flex-wrap items-center gap-1.5">{actions}</div>
      ) : null}
    </header>
  );
}

export function CardContent({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('px-4 pb-4 sm:px-5 sm:pb-5', className)} {...props} />;
}
