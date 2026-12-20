import type { Metadata } from 'next';
import { SecretView } from '@/components/secrets/secret-view';
import { navTitle } from '@/i18n/metadata';
import { resolveLocale } from '@/i18n/params';

type Props = PageProps<'/[locale]/secrets/[id]'>;

export function generateMetadata({ params }: Props): Promise<Metadata> {
  return navTitle(params, 'secrets');
}

export default async function Page({ params }: Props) {
  await resolveLocale(params);
  const { id } = await params;
  return <SecretView id={id} />;
}
