'use client';

import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { useFormat } from '@/lib/use-format';

/** "26 to 50 of 407", and the way to the pages before and after. */
export function Pager({
  page,
  pageSize,
  total,
  onPage,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const t = useTranslations('cases');
  const tc = useTranslations('common');
  const format = useFormat();
  if (total <= pageSize) return null;
  const last = Math.ceil(total / pageSize);
  return (
    <nav className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t px-3 py-2.5 sm:px-5">
      <p className="text-xs text-muted-foreground tabular">
        {t('range', {
          from: format.number((page - 1) * pageSize + 1),
          to: format.number(Math.min(total, page * pageSize)),
          total: format.number(total),
        })}
      </p>
      <div className="flex gap-1.5">
        <Button
          variant="outline"
          size="sm"
          data-action="previous"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
        >
          <ChevronLeftIcon className="rtl:rotate-180" aria-hidden />
          {tc('previous')}
        </Button>
        <Button
          variant="outline"
          size="sm"
          data-action="next"
          disabled={page >= last}
          onClick={() => onPage(page + 1)}
        >
          {tc('next')}
          <ChevronRightIcon className="rtl:rotate-180" aria-hidden />
        </Button>
      </div>
    </nav>
  );
}
