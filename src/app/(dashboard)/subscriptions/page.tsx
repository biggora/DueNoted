import { Metadata } from 'next';
import { SubscriptionsContent } from '@/components/subscriptions/subscriptions-content';

export const metadata: Metadata = {
  title: 'Subscriptions | Note Me',
  description: 'Manage your recurring subscriptions and track expenses.',
};

export default function SubscriptionsPage() {
  return <SubscriptionsContent />;
}
