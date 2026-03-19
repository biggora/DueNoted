const ACCESS_TOKEN_COOKIE_MAX_AGE = 15 * 60;

type CookieStore = {
  set: (name: string, value: string, options: Record<string, unknown>) => void;
};

function getBaseCookieOptions(httpOnly: boolean) {
  return {
    httpOnly,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
  };
}

export function getAccessTokenCookieMaxAge() {
  return ACCESS_TOKEN_COOKIE_MAX_AGE;
}

export function setAccessTokenCookie(cookieStore: CookieStore, token: string) {
  cookieStore.set('token', token, {
    ...getBaseCookieOptions(true),
    maxAge: ACCESS_TOKEN_COOKIE_MAX_AGE,
  });
}

export function setRefreshTokenCookie(cookieStore: CookieStore, token: string, maxAge: number) {
  cookieStore.set('refresh_token', token, {
    ...getBaseCookieOptions(true),
    maxAge,
  });
}

export function setRememberMeCookie(cookieStore: CookieStore, rememberMe: boolean, maxAge: number) {
  cookieStore.set('remember_me', rememberMe ? 'true' : 'false', {
    ...getBaseCookieOptions(true),
    maxAge,
  });
}

export function clearAuthCookies(cookieStore: CookieStore) {
  const expiredAt = new Date(0);

  cookieStore.set('token', '', {
    ...getBaseCookieOptions(true),
    maxAge: 0,
    expires: expiredAt,
  });

  cookieStore.set('refresh_token', '', {
    ...getBaseCookieOptions(true),
    maxAge: 0,
    expires: expiredAt,
  });

  cookieStore.set('remember_me', '', {
    ...getBaseCookieOptions(true),
    maxAge: 0,
    expires: expiredAt,
  });
}
