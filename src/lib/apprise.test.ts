import { describe, it, expect, vi, beforeEach } from 'vitest';
import { sendAppriseNotification, sendTestAppriseNotification } from './apprise';
import { getAppriseConfig } from './settings';

// Mock settings
vi.mock('./settings', () => ({
  getAppriseConfig: vi.fn(),
}));

describe('apprise', () => {
  const mockConfig = {
    enabled: true,
    url: 'https://apprise.example.com/notify',
    urls: 'mailto://user:pass@example.com',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // Mock global fetch
    global.fetch = vi.fn();
  });

  describe('sendAppriseNotification', () => {
    it('should return error if apprise is not configured', async () => {
      vi.mocked(getAppriseConfig).mockResolvedValue(null);

      const result = await sendAppriseNotification('Title', 'Message');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Apprise not configured');
    });

    it('should return error if apprise is disabled', async () => {
      vi.mocked(getAppriseConfig).mockResolvedValue({ ...mockConfig, enabled: false });

      const result = await sendAppriseNotification('Title', 'Message');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Apprise not configured');
    });

    it('should send notification successfully', async () => {
      vi.mocked(getAppriseConfig).mockResolvedValue(mockConfig);
      vi.mocked(global.fetch).mockResolvedValue({
        ok: true,
        status: 200,
      } as Response);

      const result = await sendAppriseNotification('Test Title', 'Test Message', 'success');

      expect(result.success).toBe(true);
      expect(result.statusCode).toBe(200);
      expect(global.fetch).toHaveBeenCalledWith(
        mockConfig.url,
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            urls: mockConfig.urls,
            title: 'Test Title',
            body: 'Test Message',
            type: 'success',
          }),
        })
      );
    });

    it('should handle HTTP errors from Apprise API', async () => {
      vi.mocked(getAppriseConfig).mockResolvedValue(mockConfig);
      vi.mocked(global.fetch).mockResolvedValue({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
      } as Response);

      const result = await sendAppriseNotification('Title', 'Message');

      expect(result.success).toBe(false);
      expect(result.statusCode).toBe(400);
      expect(result.error).toBe('HTTP 400: Bad Request');
    });

    it('should handle fetch exceptions', async () => {
      vi.mocked(getAppriseConfig).mockResolvedValue(mockConfig);
      vi.mocked(global.fetch).mockRejectedValue(new Error('Network error'));

      const result = await sendAppriseNotification('Title', 'Message');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Network error');
    });

    it('should use provided config instead of fetching from settings', async () => {
      const customConfig = {
        enabled: true,
        url: 'https://custom.apprise.com',
        urls: 'tgram://bottoken/ChatID',
      };

      vi.mocked(global.fetch).mockResolvedValue({
        ok: true,
        status: 200,
      } as Response);

      const result = await sendAppriseNotification('Title', 'Message', 'info', customConfig);

      expect(result.success).toBe(true);
      expect(getAppriseConfig).not.toHaveBeenCalled();
      expect(global.fetch).toHaveBeenCalledWith(customConfig.url, expect.any(Object));
    });
  });

  describe('sendTestAppriseNotification', () => {
    it('should send test notification using provided URL and URLs', async () => {
      vi.mocked(global.fetch).mockResolvedValue({
        ok: true,
        status: 200,
      } as Response);

      const testUrl = 'https://test.apprise.com';
      const testUrls = 'pover://user@token';

      const result = await sendTestAppriseNotification(testUrl, testUrls);

      expect(result.success).toBe(true);
      expect(global.fetch).toHaveBeenCalledWith(
        testUrl,
        expect.objectContaining({
          body: expect.stringContaining(testUrls),
        })
      );
    });

    it('should use configuration if URL/URLs are not provided', async () => {
      vi.mocked(getAppriseConfig).mockResolvedValue(mockConfig);
      vi.mocked(global.fetch).mockResolvedValue({
        ok: true,
        status: 200,
      } as Response);

      const result = await sendTestAppriseNotification();

      expect(result.success).toBe(true);
      expect(global.fetch).toHaveBeenCalledWith(
        mockConfig.url,
        expect.objectContaining({
          body: expect.stringContaining(mockConfig.urls),
        })
      );
    });

    it('should return error if no URL is available', async () => {
      vi.mocked(getAppriseConfig).mockResolvedValue(null);

      const result = await sendTestAppriseNotification();

      expect(result.success).toBe(false);
      expect(result.error).toBe('No Apprise API URL provided');
    });
  });
});
