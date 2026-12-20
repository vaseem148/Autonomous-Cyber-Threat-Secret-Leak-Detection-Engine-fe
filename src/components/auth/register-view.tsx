'use client';

import { Loader2Icon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { Mark } from '@/components/mark';
import { Redacted } from '@/components/redacted';
import { Problem } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { Link } from '@/i18n/navigation';
import { api } from '@/lib/api/client';
import type { AuthSession } from '@/lib/api/types';
import { useAuth } from '@/lib/auth/auth-provider';
import { AuthPage } from './auth-page';

/** What a finding looks like after it was sent. The fingerprint and the place are made up. */
const EXAMPLE = {
  mask: 'ghp_••••3kQ9',
  print: '9f2c41d07be8',
  place: 'billing-service/config/settings.py:41',
};

export function RegisterView() {
  const t = useTranslations('register');
  return (
    <AuthPage>
      <section aria-labelledby="register-title">
        <h1 id="register-title" className="text-3xl display sm:text-4xl">
          {t('title')}
        </h1>
        <p className="mt-3 max-w-lg text-base text-pretty text-muted-foreground">{t('subtitle')}</p>
        <h2 className="mt-8 caps text-muted-foreground">{t('keeps')}</h2>
        <ul className="mt-2 max-w-lg divide-y border-y text-sm">
          <li className="py-3">
            <Redacted mask={EXAMPLE.mask} className="text-base" />
            <p className="mt-1 text-muted-foreground">{t('keepsMask')}</p>
          </li>
          <li className="py-3">
            <p dir="ltr" className="w-fit font-mono text-base">
              {EXAMPLE.print}
            </p>
            <p className="mt-1 text-muted-foreground">{t('keepsPrint')}</p>
          </li>
          <li className="py-3">
            <p dir="ltr" className="w-fit font-mono text-base wrap-anywhere">
              {EXAMPLE.place}
            </p>
            <p className="mt-1 text-muted-foreground">{t('keepsPlace')}</p>
          </li>
        </ul>
        <p className="mt-4 text-base font-semibold">
          <Mark>{t('never')}</Mark>
        </p>
      </section>
      <RegisterForm />
    </AuthPage>
  );
}

function RegisterForm() {
  const t = useTranslations('register');
  const tn = useTranslations('nav');
  const auth = useAuth();
  const [form, setForm] = useState({ name: '', company: '', email: '', password: '' });
  const [error, setError] = useState<unknown>(null);
  const [pending, setPending] = useState(false);
  const set = (key: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      auth.startSession(
        await api<AuthSession>('/auth/register', {
          method: 'POST',
          body: {
            name: form.name,
            email: form.email,
            password: form.password,
            workspaceName: form.company,
          },
        }),
      );
    } catch (problem) {
      setError(problem);
      setPending(false);
    }
  }

  return (
    <Card>
      <CardHeader title={t('formTitle')} />
      <CardContent>
        <form className="grid grid-cols-1 gap-4" onSubmit={(event) => void onSubmit(event)}>
          <Field label={t('name')} htmlFor="name">
            <Input
              id="name"
              autoComplete="name"
              required
              minLength={2}
              maxLength={80}
              value={form.name}
              onChange={set('name')}
            />
          </Field>
          <Field label={t('company')} htmlFor="company" hint={t('companyHint')}>
            <Input
              id="company"
              autoComplete="organization"
              required
              minLength={2}
              maxLength={80}
              value={form.company}
              onChange={set('company')}
            />
          </Field>
          <Field label={t('email')} htmlFor="email">
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={set('email')}
              dir="ltr"
            />
          </Field>
          <Field label={t('password')} htmlFor="password" hint={t('passwordHint')}>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={form.password}
              onChange={set('password')}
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
          {t('hasAccount')}
          <Button variant="link" asChild>
            <Link href="/login">{tn('login')}</Link>
          </Button>
        </p>
      </CardContent>
    </Card>
  );
}
