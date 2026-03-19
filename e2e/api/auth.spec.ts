import { test, expect } from '../lib/fixtures';

test.describe('Authentication API', () => {
  const timestamp = Date.now();
  const testUser = {
    email: `testuser_${timestamp}@example.com`,
    password: 'Password123!',
    name: 'Test E2E User',
  };

  test('should register a new user', async ({ apiClient }) => {
    const response = await apiClient.post('/api/auth/register', {
      data: testUser,
    });

    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.data.user).toBeDefined();
    expect(body.data.user.email).toBe(testUser.email);
    expect(body.data.user.name).toBe(testUser.name);
    expect(body.data.accessToken).toBeDefined();
  });

  test('should not register user with existing email', async ({ apiClient }) => {
    const response = await apiClient.post('/api/auth/register', {
      data: testUser,
    });

    expect(response.status()).toBe(409);
    const body = await response.json();
    expect(body.message).toBe('User already exists');
  });

  test('should login successfully', async ({ apiClient }) => {
    const response = await apiClient.post('/api/auth/login', {
      data: {
        email: testUser.email,
        password: testUser.password,
      },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.data.user).toBeDefined();
    expect(body.data.user.email).toBe(testUser.email);
    expect(body.data.accessToken).toBeDefined();

    // Check if cookies are set
    const cookies = response.headers()['set-cookie'];
    expect(cookies).toBeDefined();
    expect(cookies).toContain('token=');
    expect(cookies).toContain('refresh_token=');
  });

  test('should not login with invalid credentials', async ({ apiClient }) => {
    const response = await apiClient.post('/api/auth/login', {
      data: {
        email: testUser.email,
        password: 'wrongpassword',
      },
    });

    expect(response.status()).toBe(401);
    const body = await response.json();
    expect(body.message).toBe('Invalid credentials');
  });

  test('should refresh token successfully', async ({ apiClient }) => {
    // 1. Login to get refresh token cookie
    const loginResponse = await apiClient.post('/api/auth/login', {
      data: {
        email: testUser.email,
        password: testUser.password,
      },
    });

    const setCookie = loginResponse.headers()['set-cookie'] || '';
    const cookies = setCookie
      .split('\n')
      .map((c) => c.split(';')[0])
      .join('; ');

    // 2. Call refresh endpoint with the cookie
    const refreshResponse = await apiClient.post('/api/auth/refresh', {
      headers: {
        Cookie: cookies,
      },
    });

    expect(refreshResponse.status()).toBe(200);
    const body = await refreshResponse.json();
    expect(body.data.accessToken).toBeDefined();
  });

  test('should clear auth cookies when refresh token is invalid', async ({ apiClient }) => {
    const response = await apiClient.post('/api/auth/refresh', {
      headers: {
        Cookie: 'token=stale-access; refresh_token=stale-refresh; remember_me=true',
      },
    });

    expect(response.status()).toBe(401);
    const body = await response.json();
    expect(body.message).toBe('Invalid refresh token');

    const setCookie = response.headers()['set-cookie'];
    expect(setCookie).toContain('token=');
    expect(setCookie).toContain('refresh_token=');
    expect(setCookie).toContain('remember_me=');
    expect(setCookie).toContain('1970');
  });

  test('should logout successfully', async ({ apiClient }) => {
    const response = await apiClient.post('/api/auth/logout');
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.message).toBe('Logged out successfully');

    const setCookie = response.headers()['set-cookie'];
    // Cookies should be cleared (expired)
    expect(setCookie).toContain('1970');
  });
});
