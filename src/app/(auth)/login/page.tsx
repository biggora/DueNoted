'use client';

import { LoginForm } from '@/components/forms/login-form';
import Link from 'next/link';
import { useLocale } from '@/providers/locale-provider';
import { AuthLayout } from '@/components/layout/auth-layout';

export default function LoginPage() {
  const { t } = useLocale();

  return (
    <AuthLayout
      heading={t('auth.welcomeBack', 'Welcome back')}
      subheading={t('auth.loginSubtitle', 'Please enter your details to sign in')}
    >
      {/* Form */}
      <LoginForm />

      {/* Sign Up Link */}
      <div className="text-center text-sm mt-6">
        <p className="text-muted-foreground">
          {t('auth.noAccount', "Don't have an account?")}{' '}
          <Link href="/register" className="text-primary hover:text-primary/80 font-medium">
            {t('auth.signUp', 'Create account')}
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
