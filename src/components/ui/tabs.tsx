'use client';

import { Tabs as TabsPrimitive } from 'radix-ui';
import {
  type ComponentProps,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useRef,
} from 'react';
import { cn } from '@/lib/utils';

export const Tabs = TabsPrimitive.Root;

export function TabsList({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      className={cn('scrollbar-none flex items-center gap-5 overflow-x-auto border-b', className)}
      {...props}
    />
  );
}

/**
 * Radix gives a clicked tab the focus by script, and browsers then show the ring that is meant for
 * the keyboard. This remembers that it was a click, until a key is pressed or the focus moves on.
 */
const quietWhenClicked = {
  onPointerDown: (event: PointerEvent<HTMLElement>) =>
    event.currentTarget.setAttribute('data-clicked', ''),
  onKeyDown: (event: KeyboardEvent<HTMLElement>) =>
    event.currentTarget.removeAttribute('data-clicked'),
  onBlur: (event: FocusEvent<HTMLElement>) => {
    // Still the active element: only the window lost the focus.
    if (document.activeElement !== event.currentTarget)
      event.currentTarget.removeAttribute('data-clicked');
  },
};

export function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      {...quietWhenClicked}
      className={cn(
        'inline-flex h-10 min-w-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 border-b-2 border-transparent text-sm font-medium whitespace-nowrap text-muted-foreground -outline-offset-2 transition-colors hover:text-foreground data-clicked:outline-none data-[state=active]:border-foreground data-[state=active]:font-bold data-[state=active]:text-foreground [&_svg]:size-4',
        className,
      )}
      {...props}
    />
  );
}

export function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content className={cn('pt-5', className)} {...props} />;
}

export interface Choice<T extends string> {
  value: T;
  label: ReactNode;
  icon?: ReactNode;
}

/**
 * Keyboard behaviour of a radio group: one stop for Tab, arrow keys move the choice. "Next" is to
 * the left in Arabic.
 */
function useRadioKeys<T extends string>(
  options: readonly { value: T }[],
  value: T,
  onChange: (value: T) => void,
) {
  const group = useRef<HTMLDivElement>(null);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1;
    const step = { ArrowRight: rtl, ArrowLeft: -rtl, ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const at = options.findIndex((option) => option.value === value);
    const next = options[(at + step + options.length) % options.length];
    onChange(next.value);
    group.current
      ?.querySelector<HTMLElement>(`[role="radio"][data-value="${next.value}"]`)
      ?.focus();
  };
  return { ref: group, onKeyDown };
}

/** A small single-choice group (filter, chart or table). The choice is covered by an ink bar. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  className,
}: {
  value: T;
  options: readonly Choice<T>[];
  onChange: (value: T) => void;
  label: string;
  className?: string;
}) {
  const keys = useRadioKeys(options, value, onChange);
  return (
    <div
      {...keys}
      role="radiogroup"
      aria-label={label}
      className={cn(
        'scrollbar-none inline-flex max-w-full items-stretch overflow-x-auto rounded-md border border-input bg-card',
        className,
      )}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          tabIndex={option.value === value ? 0 : -1}
          data-value={option.value}
          onClick={() => onChange(option.value)}
          className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 px-3 text-xs font-semibold whitespace-nowrap text-muted-foreground -outline-offset-4 transition-colors hover:text-foreground aria-checked:bg-bar aria-checked:text-background aria-checked:outline-background pointer-coarse:h-10 [&_svg]:size-3.5"
        >
          {option.icon}
          {option.icon ? <span className="sr-only">{option.label}</span> : option.label}
        </button>
      ))}
    </div>
  );
}
