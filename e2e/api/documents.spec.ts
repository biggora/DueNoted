import { test, expect } from '../lib/fixtures';

test.describe('Documents API', () => {
  const timestamp = Date.now();
  const testUser = {
    email: `docuser_${timestamp}@example.com`,
    password: 'Password123!',
    name: 'Doc Test User',
  };

  let accessToken: string;
  let documentId: string;

  test.beforeAll(async ({ apiClient }) => {
    // Register and login to get access token
    const regResponse = await apiClient.post('/api/auth/register', {
      data: testUser,
    });
    expect(regResponse.status()).toBe(201);
    const regBody = await regResponse.json();
    accessToken = regBody.data.accessToken;
  });

  test('should create a document', async ({ apiClient }) => {
    const documentData = {
      name: `Passport ${timestamp}`,
      type: 'passport',
      expiryDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 365).toISOString(), // 1 year from now
      documentNumber: '123456789',
      issuingAuthority: 'Test Authority',
      issueDate: new Date().toISOString(),
      notes: 'Initial test document notes',
    };

    const response = await apiClient.post('/api/documents', {
      data: documentData,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        // Note: Middleware usually passes user ID in headers, but for API tests,
        // we might need to rely on the real middleware or mock it.
        // Assuming the real middleware works and populates x-user-id from the token.
      },
    });

    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data).toBeDefined();
    expect(body.data.name).toBe(documentData.name);
    documentId = body.data.id;
  });

  test('should list documents', async ({ apiClient }) => {
    const response = await apiClient.get('/api/documents', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThan(0);
    expect(body.pagination).toBeDefined();
  });

  test('should get a single document', async ({ apiClient }) => {
    const response = await apiClient.get(`/api/documents/${documentId}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data.id).toBe(documentId);
  });

  test('should update a document', async ({ apiClient }) => {
    const updateData = {
      name: `Updated Passport ${timestamp}`,
      notes: 'Updated notes',
    };

    const response = await apiClient.patch(`/api/documents/${documentId}`, {
      data: updateData,
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data.name).toBe(updateData.name);
    expect(body.data.notes).toBe(updateData.notes);
  });

  test('should delete a document', async ({ apiClient }) => {
    const response = await apiClient.delete(`/api/documents/${documentId}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.message).toBe('Document deleted');

    // Verify it's gone
    const getResponse = await apiClient.get(`/api/documents/${documentId}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    expect(getResponse.status()).toBe(404);
  });

  test('should fail unauthorized access', async ({ apiClient }) => {
    const response = await apiClient.get('/api/documents');
    expect(response.status()).toBe(401);
  });
});
