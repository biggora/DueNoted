import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { apiHandler } from '@/lib/api-wrapper';
import { getEM } from '@/lib/db';
import { UserEntity, UserRole } from '@/entities/User.entity';
import { RefreshTokenEntity } from '@/entities/RefreshToken.entity';
import { AuthProviderEntity } from '@/entities/AuthProvider.entity';
import { UserIdentityEntity } from '@/entities/UserIdentity.entity';
import { signAccessToken, signRefreshToken } from '@/lib/jwt';
import { hashToken } from '@/lib/token';
import { logAuthAction, AuditAction } from '@/lib/audit-logger';
import { randomBytes, timingSafeEqual } from 'crypto';
import * as bcrypt from 'bcrypt';
import { DEFAULT_CURRENCY, DEFAULT_LOCALE, DEFAULT_THEME } from '@/lib/constants';
import { logger } from '@/lib/logger';
import { getAppUrl } from '@/lib/app-url';
import { resolveProviderEndpoints } from '@/lib/oidc';

interface UserInfo {
  id: string;
  email: string;
  name: string;
  avatar?: string;
}

export const GET = apiHandler(
  async (req: Request, context: { params: Promise<{ provider: string }> }) => {
    const { provider: providerSlug } = await context.params;
    const { searchParams } = new URL(req.url);
    const code = searchParams.get('code');
    const error = searchParams.get('error');

    const baseUrl = getAppUrl();

    // The state cookie is single-use: read and delete it right away.
    const cookieStore = await cookies();
    const rawState = cookieStore.get('oauth_state')?.value;
    cookieStore.delete({ name: 'oauth_state', path: '/api/auth' });

    if (error || !code) {
      return NextResponse.redirect(new URL(`/login?error=${error || 'NoCode'}`, baseUrl));
    }

    let stored: { state?: string; verifier?: string; provider?: string } | null = null;
    try {
      if (rawState) stored = JSON.parse(Buffer.from(rawState, 'base64url').toString('utf8'));
    } catch {
      stored = null;
    }
    const queryState = searchParams.get('state');
    const a = Buffer.from(stored?.state ?? '');
    const b = Buffer.from(queryState ?? '');
    if (
      !stored?.state ||
      !queryState ||
      stored.provider !== providerSlug ||
      a.length !== b.length ||
      !timingSafeEqual(a, b)
    ) {
      return NextResponse.redirect(new URL('/login?error=InvalidState', baseUrl));
    }

    const em = await getEM();
    const config = await em.findOne(AuthProviderEntity, { slug: providerSlug, enabled: true });

    if (!config) {
      return NextResponse.redirect(new URL('/login?error=ProviderDisabled', baseUrl));
    }

    const redirectUri = `${baseUrl}/api/auth/${providerSlug}/callback`;
    let userInfo: UserInfo | null = null;
    const { tokenUrl, userInfoUrl } = await resolveProviderEndpoints(config);

    if (!tokenUrl || !userInfoUrl) {
      return NextResponse.redirect(new URL('/login?error=ProviderMisconfigured', baseUrl));
    }

    try {
      // Exchange Code
      const bodyParams: Record<string, string> = {
        client_id: config.clientId,
        client_secret: config.clientSecret,
        code,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      };
      if (stored.verifier) bodyParams.code_verifier = stored.verifier;

      let response: Response;
      if (providerSlug === 'github') {
        response = await fetch(tokenUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(bodyParams),
        });
      } else {
        response = await fetch(tokenUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams(bodyParams),
        });
      }

      const tokenData = await response.json();
      if (tokenData.error) throw new Error(tokenData.error_description || 'Token Exchange Error');
      if (!response.ok || !tokenData.access_token) throw new Error('Token Exchange Error');

      const accessToken = tokenData.access_token;

      // Get User Info
      const userRes = await fetch(userInfoUrl, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const userData = await userRes.json();

      if (userData.email_verified === false) {
        return NextResponse.redirect(new URL('/login?error=EmailNotVerified', baseUrl));
      }

      const id = String(userData.id || userData.sub);
      let email = userData.email;
      const name = userData.name || userData.login || userData.given_name;
      const avatar = userData.picture || userData.avatar_url;

      // GitHub specific email logic
      if (providerSlug === 'github' && !email) {
        const emailRes = await fetch('https://api.github.com/user/emails', {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (emailRes.ok) {
          const emails = await emailRes.json();
          const primary = emails.find(
            (e: { primary?: boolean; verified?: boolean; email?: string }) =>
              e.primary && e.verified
          );
          if (primary) email = primary.email;
        }
      }

      if (!email || !id) throw new Error('Failed to retrieve user identity');

      userInfo = { id, email, name, avatar };
    } catch (err) {
      logger.error({ err }, 'OAuth error');
      return NextResponse.redirect(new URL('/login?error=OAuthExchangeFailed', baseUrl));
    }

    // --- Identity Reconciliation ---

    // 1. Check if Identity exists
    const identity = await em.findOne(
      UserIdentityEntity,
      {
        provider: providerSlug,
        providerId: userInfo.id,
      },
      { populate: ['user'] }
    );

    let user: UserEntity | null = null;

    if (identity) {
      user = identity.user;
      // Update user info if needed
      if (!user.avatarUrl && userInfo.avatar) {
        user.avatarUrl = userInfo.avatar;
        await em.flush();
      }
    } else {
      // 2. Identity doesn't exist, check User by email
      user = await em.findOne(UserEntity, { email: userInfo.email });

      if (user) {
        // Link Account
        const newIdentity = em.create(UserIdentityEntity, {
          user,
          provider: providerSlug,
          providerId: userInfo.id,
          profileData: {}, // Could store raw userData here
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        em.persist(newIdentity);
        await em.flush();
      } else {
        // 3. Create New User & Identity
        const randomPassword = randomBytes(16).toString('hex');
        const passwordHash = await bcrypt.hash(randomPassword, 10);

        user = em.create(UserEntity, {
          email: userInfo.email,
          name: userInfo.name || 'User',
          passwordHash,
          role: UserRole.USER,
          avatarUrl: userInfo.avatar,
          locale: DEFAULT_LOCALE,
          theme: DEFAULT_THEME,
          currency: DEFAULT_CURRENCY,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        const newIdentity = em.create(UserIdentityEntity, {
          user,
          provider: providerSlug,
          providerId: userInfo.id,
          profileData: {},
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        em.persist(user);
        em.persist(newIdentity);
        await em.flush();

        await logAuthAction(
          user,
          AuditAction.REGISTER,
          `User registered via ${providerSlug}: ${userInfo.email}`,
          req
        );
      }
    }

    // Issue Session Tokens
    const payload = { userId: user.id, email: user.email, role: user.role };
    const sessionAccessToken = await signAccessToken(payload);
    const sessionRefreshToken = await signRefreshToken(payload, '7d');

    const tokenHash = hashToken(sessionRefreshToken);
    const refreshTokenEntity = em.create(RefreshTokenEntity, {
      tokenHash,
      user,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      revoked: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await em.persist(refreshTokenEntity).flush();

    cookieStore.set('token', sessionAccessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 15 * 60,
      path: '/',
    });

    cookieStore.set('refresh_token', sessionRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
    });

    await logAuthAction(
      user,
      AuditAction.LOGIN,
      `User logged in via ${providerSlug}: ${user.email}`,
      req
    );

    return NextResponse.redirect(new URL('/', baseUrl));
  }
);
