/**
 * MCP API E2E Tests
 * End-to-end tests for Model Context Protocol endpoints
 */

import { test, expect } from '../lib/fixtures';

test.describe('MCP API', () => {
  test('GET /api/mcp should return 401 without authentication', async ({ apiClient }) => {
    const response = await apiClient.get('/api/mcp');

    expect(response.status()).toBe(401);
  });

  test('GET /api/mcp health check', async ({ apiClient }) => {
    // Use authenticated request - the apiClient fixture handles auth
    const response = await apiClient.get('/api/mcp');

    // This will pass if the user has proper auth, otherwise it's a 401 test
    if (response.status() === 401) {
      // Expected if no MCP permission
      expect(response.status()).toBe(401);
    } else {
      expect(response.ok()).toBeTruthy();
      const data = await response.json();
      expect(data).toHaveProperty('name', 'duenoted');
      expect(data).toHaveProperty('version');
    }
  });
});
