import { test, expect } from '../lib/fixtures';
import { addDays, subDays } from 'date-fns';

test.describe('Stats API', () => {
  const timestamp = Date.now();
  const testUser = {
    email: `stats_user_${timestamp}@example.com`,
    password: 'Password123!',
    name: 'Stats Test User',
  };

  let accessToken: string;

  test.beforeAll(async ({ apiClient }) => {
    // Register a new user to get a fresh token and empty state
    const regResponse = await apiClient.post('/api/auth/register', {
      data: testUser,
    });
    expect(regResponse.status()).toBe(201);
    const regBody = await regResponse.json();
    accessToken = regBody.data.accessToken;
  });

  test('GET /api/stats/summary returns correct urgency counts', async ({ apiClient }) => {
    const today = new Date();

    // 1. Create a Subscription due in 3 days (Urgent)
    const subUrgent = await apiClient.post('/api/subscriptions', {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: {
        name: 'Urgent Sub',
        amount: 1000,
        currency: 'USD',
        billingCycle: 'monthly',
        startDate: subDays(today, 27).toISOString(), // next billing ~3 days
        categoryId: null,
      },
    });
    expect(subUrgent.ok()).toBeTruthy();

    // 2. Create a Document expiring in 5 days (Urgent)
    const docUrgent = await apiClient.post('/api/documents', {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: {
        name: 'Urgent Doc',
        type: 'custom',
        expiryDate: addDays(today, 5).toISOString(),
      },
    });
    expect(docUrgent.ok()).toBeTruthy();

    // 3. Create a Subscription due in 15 days (Action Needed)
    const subAction = await apiClient.post('/api/subscriptions', {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: {
        name: 'Action Sub',
        amount: 2000,
        currency: 'USD',
        billingCycle: 'monthly',
        startDate: subDays(today, 15).toISOString(),
        categoryId: null,
      },
    });
    expect(subAction.ok()).toBeTruthy();

    // 4. Create a Document expiring in 25 days (Action Needed)
    const docAction = await apiClient.post('/api/documents', {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: {
        name: 'Action Doc',
        type: 'custom',
        expiryDate: addDays(today, 25).toISOString(),
      },
    });
    expect(docAction.ok()).toBeTruthy();

    // 5. Create a Document expiring in 40 days (Safe)
    const docSafe = await apiClient.post('/api/documents', {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: {
        name: 'Safe Doc',
        type: 'custom',
        expiryDate: addDays(today, 40).toISOString(),
      },
    });
    expect(docSafe.ok()).toBeTruthy();

    // Call stats endpoint
    const response = await apiClient.get('/api/stats/summary', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    expect(response.ok()).toBeTruthy();
    const json = await response.json();

    expect(json.success).toBe(true);

    console.log('Stats Response:', json.data);

    expect(json.data).toHaveProperty('upcomingCount');
    expect(json.data).toHaveProperty('actionNeededCount');

    // We expect exactly 2 urgent (1 sub + 1 doc) and 2 action needed (1 sub + 1 doc)
    // because this is a fresh user.
    expect(json.data.upcomingCount).toBe(2);
    expect(json.data.actionNeededCount).toBe(2);
  });
});
