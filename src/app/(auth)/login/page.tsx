import { Metadata } from 'next';
import { LoginContent } from '@/components/auth/login-content';
import { APP_NAME } from '@/lib/constants';

export const metadata: Metadata = {
  title: `Login | ${APP_NAME}`,
  description: `Sign in to your ${APP_NAME} account.`,
};

export default function LoginPage() {
  return <LoginContent />;
}
