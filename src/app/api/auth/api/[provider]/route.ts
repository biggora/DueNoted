import { NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-wrapper';
import { getIntegrationConfig } from '@/lib/settings';

export const GET = apiHandler(
  async (_req: Request, context: { params: Promise<{ provider: string }> }) => {
    const { provider } = await context.params;

    if (provider !== 'google' && provider !== 'github') {
      return NextResponse.redirect(
        new URL(
          '/login?error=InvalidProvider',
          process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
        )
      );
    }

    const config = await getIntegrationConfig(provider);

    if (!config.enabled || !config.clientId) {
      return NextResponse.redirect(
        new URL(
          '/login?error=ProviderDisabled',
          process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
        )
      );
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const redirectUri = `${baseUrl}/api/auth/${provider}/callback`;

    let url = '';
    if (provider === 'google') {
      const params = new URLSearchParams({
        client_id: config.clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'openid email profile',
        access_type: 'offline',
        prompt: 'consent',
      });
      url = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    } else if (provider === 'github') {
      const params = new URLSearchParams({
        client_id: config.clientId,
        redirect_uri: redirectUri,
        scope: 'user:email read:user',
      });
      url = `https://github.com/login/oauth/authorize?${params.toString()}`;
    }

    return NextResponse.redirect(url);
  }
);
