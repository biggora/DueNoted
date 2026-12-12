import { NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-wrapper';
import { getEM } from '@/lib/db';
import { AuthProviderEntity } from '@/entities/AuthProvider.entity';
import { getAppUrl } from '@/lib/app-url';
import { createPkcePair, createState, resolveProviderEndpoints } from '@/lib/oidc';

export const GET = apiHandler(
  async (_req: Request, context: { params: Promise<{ provider: string }> }) => {
    const { provider: providerSlug } = await context.params;
    const baseUrl = getAppUrl();

    const em = await getEM();
    const config = await em.findOne(AuthProviderEntity, { slug: providerSlug, enabled: true });

    if (!config) {
      return NextResponse.redirect(new URL('/login?error=ProviderNotFoundOrDisabled', baseUrl));
    }

    const redirectUri = `${baseUrl}/api/auth/${providerSlug}/callback`;
    const { authorizationUrl } = await resolveProviderEndpoints(config);

    if (!authorizationUrl) {
      return NextResponse.redirect(new URL('/login?error=ProviderMisconfigured', baseUrl));
    }

    const state = createState();
    const params = new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: config.scopes,
      state,
    });

    // GitHub does not support PKCE.
    let verifier: string | undefined;
    if (providerSlug !== 'github') {
      const pkce = createPkcePair();
      verifier = pkce.verifier;
      params.append('code_challenge', pkce.challenge);
      params.append('code_challenge_method', 'S256');
    }

    if (providerSlug === 'google') {
      params.append('access_type', 'offline');
      params.append('prompt', 'consent');
    }

    const response = NextResponse.redirect(`${authorizationUrl}?${params.toString()}`);
    response.cookies.set(
      'oauth_state',
      Buffer.from(JSON.stringify({ state, verifier, provider: providerSlug })).toString(
        'base64url'
      ),
      {
        httpOnly: true,
        secure: baseUrl.startsWith('https://'),
        sameSite: 'lax',
        path: '/api/auth',
        maxAge: 600,
      }
    );
    return response;
  }
);
