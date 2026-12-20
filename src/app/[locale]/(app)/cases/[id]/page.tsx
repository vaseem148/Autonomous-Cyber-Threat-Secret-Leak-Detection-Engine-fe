import type { Metadata } from 'next';
import { CaseView } from '@/components/cases/case-view';
import { navTitle } from '@/i18n/metadata';
import { resolveLocale } from '@/i18n/params';

type Props = PageProps<'/[locale]/cases/[id]'>;

export function generateMetadata({ params }: Props): Promise<Metadata> {
  return navTitle(params, 'cases');
}

export default async function Page({ params }: Props) {
  await resolveLocale(params);
  const { id } = await params;
  return <CaseView id={id} />;
}
