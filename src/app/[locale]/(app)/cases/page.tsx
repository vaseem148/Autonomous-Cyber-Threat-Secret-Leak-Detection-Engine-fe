import type { Metadata } from 'next';
import { CasesView } from '@/components/cases/cases-view';
import { navTitle } from '@/i18n/metadata';
import { resolveLocale } from '@/i18n/params';

type Props = PageProps<'/[locale]/cases'>;

export function generateMetadata({ params }: Props): Promise<Metadata> {
  return navTitle(params, 'cases');
}

export default async function Page({ params }: Props) {
  await resolveLocale(params);
  return <CasesView />;
}
