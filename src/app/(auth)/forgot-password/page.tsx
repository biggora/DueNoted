'use client';

import { ForgotPasswordForm } from '@/components/forms/forgot-password-form';
import Link from 'next/link';
import { useLocale } from '@/providers/locale-provider';
import { AuthLayout } from '@/components/layout/auth-layout';

export default function ForgotPasswordPage() {
  const { t } = useLocale();

  return (
    <AuthLayout
      heading={t('auth.forgotPassword', 'Forgot Password')}
      subheading={t(
        'auth.forgotPasswordSubtitle',
        "Enter your email address and we'll send you a link to reset your password"
      )}
    >
      <ForgotPasswordForm />

      <div className="mt-6 text-center text-sm">
        <p className="text-muted-foreground">
          {t('auth.rememberPassword', 'Remember your password?')}{' '}
          <Link href="/login" className="text-primary hover:text-primary/80 font-medium">
            {t('auth.signIn', 'Sign in')}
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
