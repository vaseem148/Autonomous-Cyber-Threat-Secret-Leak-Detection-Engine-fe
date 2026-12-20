import type { Metadata } from 'next';
import { SecretsView } from '@/components/secrets/secrets-view';
import { navTitle } from '@/i18n/metadata';
import { resolveLocale } from '@/i18n/params';

type Props = PageProps<'/[locale]/secrets'>;

export function generateMetadata({ params }: Props): Promise<Metadata> {
  return navTitle(params, 'secrets');
}

export default async function Page({ params }: Props) {
  await resolveLocale(params);
  return <SecretsView />;
}
