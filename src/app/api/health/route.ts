import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';

export async function GET() {
  try {
    const em = await getEM();
    await em.getConnection().execute('SELECT 1');
    return NextResponse.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: 'unhealthy',
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
