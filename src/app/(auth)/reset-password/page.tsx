'use client';

import { ResetPasswordForm } from '@/components/forms/reset-password-form';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { useLocale } from '@/providers/locale-provider';
import { AuthLayout } from '@/components/layout/auth-layout';

function ResetPasswordContent() {
  const { t } = useLocale();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  if (!token) {
    return (
      <div className="text-center space-y-4">
        <div className="text-destructive">
          <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>
        <p className="text-muted-foreground">
          {t(
            'auth.invalidToken',
            'Invalid or missing reset token. Please request a new password reset link.'
          )}
        </p>
        <Link
          href="/forgot-password"
          className="inline-block text-primary underline underline-offset-4 hover:text-primary/80"
        >
          {t('auth.requestNewLink', 'Request new link')}
        </Link>
      </div>
    );
  }

  return <ResetPasswordForm token={token} />;
}

export default function ResetPasswordPage() {
  const { t } = useLocale();

  return (
    <AuthLayout
      heading={t('auth.resetPassword', 'Reset Password')}
      subheading={t('auth.resetPasswordSubtitle', 'Enter your new password below')}
    >
      <Suspense
        fallback={<div className="text-center py-8">{t('common.loading', 'Loading...')}</div>}
      >
        <ResetPasswordContent />
      </Suspense>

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
