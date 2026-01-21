import { test, expect } from '../lib/fixtures';

test.describe('Subscriptions API', () => {
  const timestamp = Date.now();
  const testUser = {
    email: `subuser_${timestamp}@example.com`,
    password: 'Password123!',
    name: 'Subscription Test User',
  };

  let accessToken: string;
  let subscriptionId: string;

  test.beforeAll(async ({ apiClient }) => {
    const regResponse = await apiClient.post('/api/auth/register', {
      data: testUser,
    });
    expect(regResponse.status()).toBe(201);
    const regBody = await regResponse.json();
    accessToken = regBody.data.accessToken;
  });

  test('should create a subscription', async ({ apiClient }) => {
    const subscriptionData = {
      name: `Netflix ${timestamp}`,
      amount: 15.99,
      currency: 'USD',
      billingCycle: 'monthly',
      startDate: new Date().toISOString(),
      notes: 'Test subscription notes',
    };

    const response = await apiClient.post('/api/subscriptions', {
      data: subscriptionData,
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data.name).toBe(subscriptionData.name);
    subscriptionId = body.data.id;
  });

  test('should list subscriptions', async ({ apiClient }) => {
    const response = await apiClient.get('/api/subscriptions', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThan(0);
  });

  test('should get a single subscription', async ({ apiClient }) => {
    const response = await apiClient.get(`/api/subscriptions/${subscriptionId}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data.id).toBe(subscriptionId);
  });

  test('should update a subscription', async ({ apiClient }) => {
    const updateData = {
      name: `Updated Netflix ${timestamp}`,
      amount: 19.99,
    };

    const response = await apiClient.patch(`/api/subscriptions/${subscriptionId}`, {
      data: updateData,
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data.name).toBe(updateData.name);
    expect(parseFloat(body.data.amount)).toBe(updateData.amount);
  });

  test('should delete a subscription', async ({ apiClient }) => {
    const response = await apiClient.delete(`/api/subscriptions/${subscriptionId}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);

    // Verify gone
    const getResponse = await apiClient.get(`/api/subscriptions/${subscriptionId}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    expect(getResponse.status()).toBe(404);
  });
});
