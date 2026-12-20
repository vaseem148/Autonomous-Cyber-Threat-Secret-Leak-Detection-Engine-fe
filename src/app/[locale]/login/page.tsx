import type { Metadata } from 'next';
import { LoginView } from '@/components/auth/login-view';
import { navTitle } from '@/i18n/metadata';
import { resolveLocale } from '@/i18n/params';

type Props = PageProps<'/[locale]/login'>;

export function generateMetadata({ params }: Props): Promise<Metadata> {
  return navTitle(params, 'login');
}

export default async function Page({ params }: Props) {
  await resolveLocale(params);
  return <LoginView />;
}
