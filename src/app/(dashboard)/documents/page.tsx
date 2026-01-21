import { Metadata } from 'next';
import { DocumentsContent } from '@/components/documents/documents-content';

export const metadata: Metadata = {
  title: 'Documents | Note Me',
  description: 'Track your important documents, expiry dates, and renewals.',
};

export default function DocumentsPage() {
  return <DocumentsContent />;
}
