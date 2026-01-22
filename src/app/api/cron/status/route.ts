import { NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-wrapper';
import { getSetting } from '@/lib/settings';

export const GET = apiHandler(async () => {
  const lastRun = await getSetting('system_cron_last_run');
  return NextResponse.json({
    success: true,
    data: {
      lastRun,
    },
  });
});
