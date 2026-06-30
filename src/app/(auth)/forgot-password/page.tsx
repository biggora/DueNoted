'use client';

import { ForgotPasswordForm } from '@/components/forms/forgot-password-form';
import Link from 'next/link';
import { useLocale } from '@/providers/locale-provider';
import { AuthLayout } from '@/components/layout/auth-layout';

export default function ForgotPasswordPage() {
  const { t } = useLocale();

  return (
    <AuthLayout
      heading={t('auth.forgotPassword')}
      subheading={t('auth.forgotPasswordSubtitle')}
    >
      <ForgotPasswordForm />

      <div className="mt-6 text-center text-sm">
        <p className="text-muted-foreground">
          {t('auth.rememberPassword')}{' '}
          <Link href="/login" className="text-primary hover:text-primary/80 font-medium">
            {t('auth.signIn')}
          </Link>
        </p>
      </div>

      {/* Terms & Privacy */}
      <div className="text-center text-xs text-muted-foreground mt-8">
        <Link href="/terms" className="text-primary hover:text-primary/80">
          {t('auth.terms')}
        </Link>{' '}
        /{' '}
        <Link href="/privacy" className="text-primary hover:text-primary/80">
          {t('auth.privacy')}
        </Link>
      </div>
    </AuthLayout>
  );
}
