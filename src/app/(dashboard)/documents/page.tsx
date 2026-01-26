import { Metadata } from 'next';
import { DocumentsContent } from '@/components/documents/documents-content';
import { APP_NAME } from '@/lib/constants';

export const metadata: Metadata = {
  title: `Documents | ${APP_NAME}`,
  description: 'Track your important documents, expiry dates, and renewals.',
};

export default function DocumentsPage() {
  return <DocumentsContent />;
}
