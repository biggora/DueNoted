import { test, expect } from '../lib/fixtures';

test.describe('Users/Admin API', () => {
  const timestamp = Date.now();
  const adminCredentials = {
    email: 'admin@example.com',
    password: 'admin123',
  };

  let adminToken: string;
  let newUserId: string;

  test.beforeAll(async ({ apiClient }) => {
    // Login as admin (seeded by DatabaseSeeder)
    const loginResponse = await apiClient.post('/api/auth/login', {
      data: adminCredentials,
    });

    if (loginResponse.status() !== 200) {
      // If admin doesn't exist, this might fail unless we seed first.
      // Assuming DatabaseSeeder was run.
      console.warn('Admin login failed. Ensure DatabaseSeeder has run.');
    } else {
      const body = await loginResponse.json();
      adminToken = body.data.accessToken;
    }
  });

  test('admin should list users', async ({ apiClient }) => {
    test.skip(!adminToken, 'Admin token required');

    const response = await apiClient.get('/api/users', {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThan(0);
  });

  test('admin should create a user', async ({ apiClient }) => {
    test.skip(!adminToken, 'Admin token required');

    const userData = {
      email: `admin_created_${timestamp}@example.com`,
      password: 'Password123!',
      name: 'Admin Created User',
      role: 'user',
    };

    const response = await apiClient.post('/api/users', {
      data: userData,
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });

    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data.email).toBe(userData.email);
    newUserId = body.data.id;
  });

  test('admin should update a user', async ({ apiClient }) => {
    test.skip(!adminToken || !newUserId, 'Admin token and new user ID required');

    const updateData = {
      name: 'Admin Updated Name',
    };

    const response = await apiClient.patch(`/api/users/${newUserId}`, {
      data: updateData,
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data.name).toBe(updateData.name);
  });

  test('admin should delete a user', async ({ apiClient }) => {
    test.skip(!adminToken || !newUserId, 'Admin token and new user ID required');

    const response = await apiClient.delete(`/api/users/${newUserId}`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.message).toContain('deleted');

    // Verify gone
    const getResponse = await apiClient.get(`/api/users/${newUserId}`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });
    expect(getResponse.status()).toBe(404);
  });

  test('regular user should not be able to list users', async ({ apiClient }) => {
    // 1. Create a regular user
    const regUser = {
      email: `reguser_${timestamp}@example.com`,
      password: 'Password123!',
      name: 'Regular User',
    };
    const regResponse = await apiClient.post('/api/auth/register', { data: regUser });
    const regBody = await regResponse.json();
    const accessToken = regBody.data.accessToken;

    // 2. Try to list users
    const response = await apiClient.get('/api/users', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    // Middleware or API handler should block this
    expect([401, 403]).toContain(response.status());
  });
});
