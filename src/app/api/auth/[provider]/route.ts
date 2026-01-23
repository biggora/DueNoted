import { NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-wrapper';
import { getEM } from '@/lib/db';
import { AuthProviderEntity } from '@/entities/AuthProvider.entity';

export const GET = apiHandler(
  async (_req: Request, context: { params: Promise<{ provider: string }> }) => {
    const { provider: providerSlug } = await context.params;

    const em = await getEM();
    const config = await em.findOne(AuthProviderEntity, { slug: providerSlug, enabled: true });

    if (!config) {
      return NextResponse.redirect(
        new URL(
          '/login?error=ProviderNotFoundOrDisabled',
          process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
        )
      );
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const redirectUri = `${baseUrl}/api/auth/${providerSlug}/callback`;

    let url = '';

    // If OIDC issuer is present, we could dynamically discover, but for simplicity we rely on manual fields or standard defaults
    // If it's standard Google/GitHub, we might have specific logic, but let's try to be generic if possible.
    // However, Google/GitHub have specific param names sometimes (like access_type or prompt).
    // Let's use the DB fields primarily.

    let authorizationUrl = config.authorizationUrl;

    // Fallbacks for well-knowns if URLs are missing but slug matches
    if (providerSlug === 'google' && !authorizationUrl) {
      authorizationUrl = 'https://accounts.google.com/o/oauth2/v2/auth';
    } else if (providerSlug === 'github' && !authorizationUrl) {
      authorizationUrl = 'https://github.com/login/oauth/authorize';
    }

    if (!authorizationUrl) {
      return NextResponse.redirect(
        new URL(
          '/login?error=ProviderMisconfigured',
          process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
        )
      );
    }

    const params = new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: config.scopes,
    });

    if (providerSlug === 'google') {
      params.append('access_type', 'offline');
      params.append('prompt', 'consent');
    }

    url = `${authorizationUrl}?${params.toString()}`;

    return NextResponse.redirect(url);
  }
);
