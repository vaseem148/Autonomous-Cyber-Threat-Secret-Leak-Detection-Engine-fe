import type { Metadata } from 'next';
import { RegisterView } from '@/components/auth/register-view';
import { navTitle } from '@/i18n/metadata';
import { resolveLocale } from '@/i18n/params';

type Props = PageProps<'/[locale]/register'>;

export function generateMetadata({ params }: Props): Promise<Metadata> {
  return navTitle(params, 'register');
}

export default async function Page({ params }: Props) {
  await resolveLocale(params);
  return <RegisterView />;
}
