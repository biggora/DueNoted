/**
 * Public base URL of the app, resolved at runtime (server-side).
 * `APP_URL` is not NEXT_PUBLIC_, so Next does not inline it at build time.
 */
export function getAppUrl(): string {
  const raw = [process.env.APP_URL, process.env.NEXT_PUBLIC_APP_URL]
    .map((v) => v?.trim())
    .find((v) => v);
  return (raw || 'http://localhost:3000').replace(/\/+$/, '');
}
