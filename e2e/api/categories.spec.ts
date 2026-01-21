import { test, expect } from '../lib/fixtures';

interface CategoryData {
  id: string;
  name: string;
  isSystem: boolean;
  color: string;
}

test.describe('Categories API', () => {
  const timestamp = Date.now();
  const testUser = {
    email: `catuser_${timestamp}@example.com`,
    password: 'Password123!',
    name: 'Category Test User',
  };

  let accessToken: string;
  let categoryId: string;

  test.beforeAll(async ({ apiClient }) => {
    const regResponse = await apiClient.post('/api/auth/register', {
      data: testUser,
    });
    expect(regResponse.status()).toBe(201);
    const regBody = await regResponse.json();
    accessToken = regBody.data.accessToken;
  });

  test('should list categories (including system ones)', async ({ apiClient }) => {
    const response = await apiClient.get('/api/categories', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThan(0);

    // Check for some system categories (based on DatabaseSeeder or common ones)
    const hasSystem = body.data.some((c: CategoryData) => c.isSystem === true);
    expect(hasSystem).toBe(true);
  });

  test('should create a custom category', async ({ apiClient }) => {
    const categoryData = {
      name: `Custom Cat ${timestamp}`,
      color: '#FF5733',
      icon: 'Tag',
    };

    const response = await apiClient.post('/api/categories', {
      data: categoryData,
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data.name).toBe(categoryData.name);
    expect(body.data.isSystem).toBe(false);
    categoryId = body.data.id;
  });

  test('should update a custom category', async ({ apiClient }) => {
    const updateData = {
      name: `Updated Cat ${timestamp}`,
      color: '#33FF57',
    };

    const response = await apiClient.patch(`/api/categories/${categoryId}`, {
      data: updateData,
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data.name).toBe(updateData.name);
    expect(body.data.color).toBe(updateData.color);
  });

  test('should delete a custom category', async ({ apiClient }) => {
    const response = await apiClient.delete(`/api/categories/${categoryId}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.message).toContain('deleted');

    // Verify it's gone
    const listResponse = await apiClient.get('/api/categories', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    const listBody = await listResponse.json();
    const exists = listBody.data.some((c: CategoryData) => c.id === categoryId);
    expect(exists).toBe(false);
  });

  test('should not allow deleting system categories', async ({ apiClient }) => {
    // 1. Get a system category ID
    const listResponse = await apiClient.get('/api/categories', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    const listBody = await listResponse.json();
    const systemCat = listBody.data.find((c: CategoryData) => c.isSystem === true);

    if (systemCat) {
      const response = await apiClient.delete(`/api/categories/${systemCat.id}`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      expect(response.status()).toBe(403);
      const body = await response.json();
      expect(body.message).toBe('System categories cannot be deleted');
    }
  });
});
