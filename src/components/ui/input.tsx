import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/** 16 px on phones, because iOS zooms into fields with smaller text. */
export const fieldClasses =
  'w-full min-w-0 rounded-md border border-input bg-card px-2.5 text-[1rem] transition-colors placeholder:text-muted-foreground hover:border-foreground/60 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-alarm sm:text-sm';

export function Input({ className, type, ...props }: ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(fieldClasses, 'h-10 sm:h-9 pointer-coarse:h-10', className)}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(fieldClasses, 'min-h-20 scrollbar-thin py-2 leading-relaxed', className)}
      {...props}
    />
  );
}

/** Native select: accessible, mobile-friendly and RTL-aware out of the box. */
export function NativeSelect({ className, children, ...props }: ComponentProps<'select'>) {
  return (
    <select
      data-slot="select"
      className={cn(
        fieldClasses,
        'h-10 cursor-pointer appearance-none bg-[length:14px] bg-[position:right_0.6rem_center] bg-no-repeat pe-8 sm:h-9 rtl:bg-[position:left_0.6rem_center] pointer-coarse:h-10 [&>option]:bg-popover [&>option]:text-popover-foreground',
        className,
      )}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23858c93' stroke-width='2.5'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
      }}
      {...props}
    >
      {children}
    </select>
  );
}
