import { Label as LabelPrimitive, Switch as SwitchPrimitive } from 'radix-ui';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Label({ className, ...props }: ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn('text-sm font-semibold select-none', className)}
      {...props}
    />
  );
}

/** Label + control + optional hint or error, stacked. */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('grid grid-cols-1 content-start gap-1.5', className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? (
        <p className="text-xs text-alarm" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

/** A small bar that slides. Filled with ink when it is on. */
export function Switch({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        'group relative inline-flex h-5 w-10 shrink-0 cursor-pointer items-center rounded-md border border-input bg-card p-0.5 transition-colors before:absolute before:-inset-2.5 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-foreground data-[state=checked]:bg-foreground',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="block h-full w-4 rounded-[1px] bg-input transition-[translate,background-color] data-[state=checked]:translate-x-4.5 data-[state=checked]:bg-background rtl:data-[state=checked]:-translate-x-4.5" />
    </SwitchPrimitive.Root>
  );
}
