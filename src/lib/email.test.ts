import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import nodemailer from 'nodemailer';
import { sendEmail, isEmailConfigured } from './email';

// Mock settings to avoid DB calls and force env var usage
vi.mock('@/lib/settings', () => ({
  getSmtpConfig: vi.fn().mockResolvedValue(null),
  getEmailConfigSource: vi.fn().mockResolvedValue('environment'),
}));

vi.mock('nodemailer', () => ({
  default: {
    createTransport: vi.fn(() => ({
      sendMail: vi.fn().mockResolvedValue({ messageId: '123' }),
    })),
  },
}));

describe('email', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe('isEmailConfigured', () => {
    it('should return false if settings are missing', () => {
      delete process.env.SMTP_HOST;
      expect(isEmailConfigured()).toBe(false);
    });

    it('should return true if all required settings are present', () => {
      process.env.SMTP_HOST = 'smtp.example.com';
      process.env.SMTP_USER = 'user';
      process.env.SMTP_PASS = 'pass';
      expect(isEmailConfigured()).toBe(true);
    });
  });

  describe('sendEmail', () => {
    it('should return false if not configured', async () => {
      delete process.env.SMTP_HOST;
      const result = await sendEmail({ to: 't@e.com', subject: 'hi' });
      expect(result).toBe(false);
      expect(nodemailer.createTransport).not.toHaveBeenCalled();
    });

    it('should send email and return true if configured', async () => {
      process.env.SMTP_HOST = 'smtp.example.com';
      process.env.SMTP_USER = 'user';
      process.env.SMTP_PASS = 'pass';

      const result = await sendEmail({ to: 't@e.com', subject: 'hi' });
      expect(result).toBe(true);
      expect(nodemailer.createTransport).toHaveBeenCalled();
    });

    it('should return false if sending fails', async () => {
      process.env.SMTP_HOST = 'smtp.example.com';
      process.env.SMTP_USER = 'user';
      process.env.SMTP_PASS = 'pass';

      const mockTransporter = {
        sendMail: vi.fn().mockRejectedValue(new Error('Send failed')),
      };
      (nodemailer.createTransport as ReturnType<typeof vi.fn>).mockReturnValue(mockTransporter);

      const result = await sendEmail({ to: 't@e.com', subject: 'hi' });
      expect(result).toBe(false);
    });
  });
});
