import type { Metadata } from 'next';
import { DecoysView } from '@/components/decoys/decoys-view';
import { navTitle } from '@/i18n/metadata';
import { resolveLocale } from '@/i18n/params';

type Props = PageProps<'/[locale]/decoys'>;

export function generateMetadata({ params }: Props): Promise<Metadata> {
  return navTitle(params, 'decoys');
}

export default async function Page({ params }: Props) {
  await resolveLocale(params);
  return <DecoysView />;
}
