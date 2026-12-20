'use client';

import { Loader2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { Problem } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { Link } from '@/i18n/navigation';
import { useAuth } from '@/lib/auth/auth-provider';
import { DEMO_PASSWORD } from '@/lib/config';
import { useHealth } from '@/lib/queries';
import { AuthPage } from './auth-page';
import { DemoLogin } from './demo-login';

export function LoginView() {
  const t = useTranslations('login');
  return (
    <AuthPage>
      <section aria-labelledby="demo-title">
        <h1 id="demo-title" className="text-3xl display sm:text-4xl">
          {t('demoTitle')}
        </h1>
        <p className="mt-3 max-w-lg text-base text-pretty text-muted-foreground">{t('demoBody')}</p>
        <SeedProgress />
        <DemoLogin className="mt-6 max-w-lg" />
        <p className="mt-4 text-sm text-muted-foreground">
          {t.rich('demoPassword', {
            password: () => (
              <code dir="ltr" className="font-mono text-foreground">
                {DEMO_PASSWORD}
              </code>
            ),
          })}
        </p>
      </section>
      <LoginForm />
    </AuthPage>
  );
}

/** After a cold start the API writes the demo data first. Say so instead of failing to sign in. */
function SeedProgress() {
  const t = useTranslations('login');
  const { data } = useHealth();
  if (data?.seed.state !== 'running') return null;
  const percent = Math.round(data.seed.percent);
  return (
    <div role="status" className="mt-5 max-w-lg text-sm">
      <p>{t('seeding', { percent })}</p>
      <div className="mt-2 h-2 bg-secondary" aria-hidden>
        <div className="h-full bg-bar transition-[width]" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

function LoginForm() {
  const t = useTranslations('login');
  const tn = useTranslations('nav');
  const auth = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await auth.login(email, password);
    } catch (problem) {
      setError(problem);
      setPending(false);
    }
  }

  return (
    <Card>
      <CardHeader title={t('title')} note={t('subtitle')} />
      <CardContent>
        <form className="grid grid-cols-1 gap-4" onSubmit={(event) => void onSubmit(event)}>
          <Field label={t('email')} htmlFor="email">
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              dir="ltr"
            />
          </Field>
          <Field label={t('password')} htmlFor="password">
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              dir="ltr"
            />
          </Field>
          <Problem error={error} />
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            {t('submit')}
          </Button>
        </form>
        <p className="mt-4 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
          {t('noAccount')}
          <Button variant="link" asChild>
            <Link href="/register">{tn('register')}</Link>
          </Button>
        </p>
      </CardContent>
    </Card>
  );
}
