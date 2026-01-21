'use client';

import { RegisterForm } from '@/components/forms/register-form';
import Link from 'next/link';
import { useLocale } from '@/providers/locale-provider';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { AuthLayout } from '@/components/layout/auth-layout';

export default function RegisterPage() {
  const { t } = useLocale();
  useDocumentTitle(t('auth.register', 'Register'));

  return (
    <AuthLayout
      heading={t('auth.createAccount', 'Create an account')}
      subheading={t('auth.registerSubtitle', 'Enter your details below to create your account')}
    >
      {/* Form */}
      <RegisterForm />

      {/* Already have Account Link */}
      <div className="text-center text-sm mt-6">
        <p className="text-muted-foreground">
          {t('auth.hasAccount', 'Already have an account?')}{' '}
          <Link href="/login" className="text-primary hover:text-primary/80 font-medium">
            {t('auth.login', 'Sign in')}
          </Link>
        </p>
      </div>

      {/* Terms & Privacy */}
      <div className="text-center text-xs text-muted-foreground mt-8">
        <Link href="/terms" className="text-primary hover:text-primary/80">
          {t('auth.terms', 'Terms of Service')}
        </Link>{' '}
        /{' '}
        <Link href="/privacy" className="text-primary hover:text-primary/80">
          {t('auth.privacy', 'Privacy Policy')}
        </Link>
      </div>
    </AuthLayout>
  );
}
