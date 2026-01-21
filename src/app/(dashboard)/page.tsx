import { Metadata } from 'next';
import { DashboardContent } from '@/components/dashboard/dashboard-content';

export const metadata: Metadata = {
  title: 'Dashboard | Note Me',
  description: 'Overview of your subscriptions, documents, and upcoming events.',
};

export default function DashboardPage() {
  return <DashboardContent />;
}
