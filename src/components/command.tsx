'use client';

import { CheckIcon, CopyIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ComponentProps, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** Copies a text and says so for a moment. */
export function CopyButton({
  value,
  ...props
}: Omit<ComponentProps<typeof Button>, 'value' | 'onClick' | 'children'> & { value: string }) {
  const t = useTranslations('common');
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1_800);
    return () => clearTimeout(timer);
  }, [copied]);
  // The clipboard is missing on pages without https, which is a failure like any other.
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      toast.error(t('failed'));
    }
  };
  const Icon = copied ? CheckIcon : CopyIcon;
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={copied ? t('copied') : t('copy')}
      title={t('copy')}
      data-copied={copied || undefined}
      {...props}
      onClick={() => void copy()}
    >
      <Icon aria-hidden />
      <span role="status" className="sr-only">
        {copied ? t('copied') : ''}
      </span>
    </Button>
  );
}

/** Something to type into a terminal, with a button that copies it. Left to right, as it is there. */
export function Command({ children, className }: { children: string; className?: string }) {
  return (
    <div
      dir="ltr"
      className={cn(
        'flex items-start rounded-md border border-input bg-card text-start',
        className,
      )}
    >
      <code className="min-w-0 flex-1 px-3 py-1.5 font-mono text-xs leading-5 raw-text pointer-coarse:py-2.5">
        {children}
      </code>
      <CopyButton value={children} />
    </div>
  );
}
