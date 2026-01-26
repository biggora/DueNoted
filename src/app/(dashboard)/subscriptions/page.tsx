import { Metadata } from 'next';
import { SubscriptionsContent } from '@/components/subscriptions/subscriptions-content';
import { APP_NAME } from '@/lib/constants';

export const metadata: Metadata = {
  title: `Subscriptions | ${APP_NAME}`,
  description: 'Manage your recurring subscriptions and track expenses.',
};

export default function SubscriptionsPage() {
  return <SubscriptionsContent />;
}
