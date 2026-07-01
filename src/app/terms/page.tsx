import type { Metadata } from 'next';
import Link from 'next/link';
import { APP_NAME } from '@/lib/constants';

export const metadata: Metadata = {
  title: `Terms of Service | ${APP_NAME}`,
  description: `Terms of Service for ${APP_NAME}.`,
};

export default function TermsPage() {
  return (
    <div className="container mx-auto max-w-3xl px-4 py-12">
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-foreground">Terms of Service</h1>
          <p className="text-sm text-muted-foreground">Last updated: Jan 27, 2026</p>
        </div>

        <p className="rounded-md border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          This legal page is currently available in English only. Эта юридическая страница пока
          доступна только на английском.
        </p>

        <div className="space-y-4 text-sm text-muted-foreground">
          <p>
            Welcome to {APP_NAME}. By accessing or using the service, you agree to these Terms of
            Service. If you do not agree, do not use the service.
          </p>

          <div className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">Use of the Service</h2>
            <p>
              You are responsible for your account activity and the accuracy of data you add. You
              agree not to misuse the service, attempt to access unauthorized areas, or disrupt
              availability for others.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">Subscriptions and Documents</h2>
            <p>
              The service provides tools to track subscriptions, documents, and reminders. We do not
              guarantee the accuracy of third-party data or external billing schedules.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">Account Security</h2>
            <p>
              Keep your credentials secure. Notify us promptly of any unauthorized use or suspected
              breach.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">Changes</h2>
            <p>
              We may update these terms from time to time. Continued use of the service after
              changes means you accept the updated terms.
            </p>
          </div>
        </div>

        <div className="text-sm text-muted-foreground">
          <span>Need more details? Review our </span>
          <Link href="/privacy" className="text-primary hover:text-primary/80">
            Privacy Policy
          </Link>
          <span>.</span>
        </div>
      </div>
    </div>
  );
}
