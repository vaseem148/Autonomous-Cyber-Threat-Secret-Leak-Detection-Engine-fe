import type { Metadata } from 'next';
import { AccuracyView } from '@/components/accuracy/accuracy-view';
import { navTitle } from '@/i18n/metadata';
import { resolveLocale } from '@/i18n/params';

type Props = PageProps<'/[locale]/accuracy'>;

export function generateMetadata({ params }: Props): Promise<Metadata> {
  return navTitle(params, 'accuracy');
}

export default async function Page({ params }: Props) {
  await resolveLocale(params);
  return <AccuracyView />;
}
