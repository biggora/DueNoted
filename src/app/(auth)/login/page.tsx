import { Metadata } from 'next';
import { LoginContent } from '@/components/auth/login-content';

export const metadata: Metadata = {
  title: 'Login | Note Me',
  description: 'Sign in to your Note Me account.',
};

export default function LoginPage() {
  return <LoginContent />;
}
