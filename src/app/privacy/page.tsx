import type { Metadata } from 'next';
import Link from 'next/link';
import { APP_NAME } from '@/lib/constants';

export const metadata: Metadata = {
  title: `Privacy Policy | ${APP_NAME}`,
  description: `Privacy Policy for ${APP_NAME}.`,
};

export default function PrivacyPage() {
  return (
    <div className="container mx-auto max-w-3xl px-4 py-12">
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-foreground">Privacy Policy</h1>
          <p className="text-sm text-muted-foreground">Last updated: Jan 27, 2026</p>
        </div>

        <p className="rounded-md border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          This legal page is currently available in English only. Эта юридическая страница пока
          доступна только на английском.
        </p>

        <div className="space-y-4 text-sm text-muted-foreground">
          <p>
            This policy explains how {APP_NAME} collects, uses, and protects your data when you use
            the service.
          </p>

          <div className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">Information We Collect</h2>
            <p>
              We store the information you provide, such as subscription details, documents,
              reminders, and account details needed to operate the service.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">How We Use Data</h2>
            <p>
              Data is used to deliver features, send reminders, and improve the service. We do not
              sell your personal data.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">Data Retention</h2>
            <p>
              Your data is retained while your account is active. You can request deletion or remove
              data at any time within the app.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">Security</h2>
            <p>
              We use industry-standard security practices, including encryption and access controls,
              to protect your data.
            </p>
          </div>
        </div>

        <div className="text-sm text-muted-foreground">
          <span>Looking for usage terms? Read our </span>
          <Link href="/terms" className="text-primary hover:text-primary/80">
            Terms of Service
          </Link>
          <span>.</span>
        </div>
      </div>
    </div>
  );
}
