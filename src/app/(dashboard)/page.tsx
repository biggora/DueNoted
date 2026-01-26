import { Metadata } from 'next';
import { DashboardContent } from '@/components/dashboard/dashboard-content';
import { APP_NAME } from '@/lib/constants';

export const metadata: Metadata = {
  title: `Dashboard | ${APP_NAME}`,
  description: 'Overview of your subscriptions, documents, and upcoming events.',
};

export default function DashboardPage() {
  return <DashboardContent />;
}
