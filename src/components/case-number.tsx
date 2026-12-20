import { useTranslations } from 'next-intl';
import { formatCaseNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

/** Cases are numbered like files: "No. 0041". */
export function CaseNumber({ value, className }: { value: number; className?: string }) {
  const t = useTranslations('signs');
  return (
    <span className={cn('font-mono whitespace-nowrap tabular', className)}>
      {t('caseNumber', { number: formatCaseNumber(value) })}
    </span>
  );
}
