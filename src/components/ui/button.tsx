import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/** Buttons grow to 40 px where a finger has to hit them. */
export const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md text-sm font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          'border border-transparent bg-primary text-primary-foreground not-disabled:hover:bg-primary/85',
        outline: 'border border-input bg-card not-disabled:hover:bg-secondary',
        secondary: 'bg-secondary text-secondary-foreground not-disabled:hover:bg-border',
        ghost:
          'font-medium text-muted-foreground not-disabled:hover:bg-secondary not-disabled:hover:text-foreground',
        /** For what cannot be undone, and for starting an attack. */
        alarm: 'border border-alarm text-alarm not-disabled:hover:bg-alarm-soft',
        link: 'text-foreground underline decoration-input underline-offset-4 hover:decoration-foreground',
      },
      size: {
        default: 'h-9 px-3.5 pointer-coarse:h-10',
        sm: 'h-8 px-2.5 text-xs pointer-coarse:h-10 [&_svg:not([class*="size-"])]:size-3.5',
        lg: 'h-11 px-5 text-base',
        icon: 'size-9 pointer-coarse:size-10',
        'icon-sm': 'size-8 pointer-coarse:size-10 [&_svg:not([class*="size-"])]:size-3.5',
      },
    },
    // A link stands in a line of text, so it has no padding at its sides, whatever its size.
    compoundVariants: [{ variant: 'link', className: 'px-0' }],
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

export function Button({
  className,
  variant,
  size,
  asChild = false,
  type,
  ...props
}: ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'button';
  return (
    <Comp
      data-slot="button"
      type={asChild ? undefined : (type ?? 'button')}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}
