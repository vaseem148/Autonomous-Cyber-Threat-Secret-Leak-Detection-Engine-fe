import type { Metadata } from 'next';
import { LeakView } from '@/components/leak/leak-view';
import { navTitle } from '@/i18n/metadata';
import { resolveLocale } from '@/i18n/params';

type Props = PageProps<'/[locale]/leak'>;

export function generateMetadata({ params }: Props): Promise<Metadata> {
  return navTitle(params, 'leak');
}

export default async function Page({ params }: Props) {
  await resolveLocale(params);
  return <LeakView />;
}
