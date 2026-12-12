import { describe, it, expect, afterEach, vi } from 'vitest';
import { getAppUrl } from './app-url';

describe('getAppUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('prefers APP_URL and strips trailing slashes and whitespace', () => {
    vi.stubEnv('APP_URL', '  https://app.example.com/ ');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://public.example.com');
    expect(getAppUrl()).toBe('https://app.example.com');
  });

  it('falls back to NEXT_PUBLIC_APP_URL when APP_URL is blank', () => {
    vi.stubEnv('APP_URL', '  ');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://public.example.com/');
    expect(getAppUrl()).toBe('https://public.example.com');
  });

  it('falls back to localhost', () => {
    vi.stubEnv('APP_URL', '');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', '');
    expect(getAppUrl()).toBe('http://localhost:3000');
  });
});
