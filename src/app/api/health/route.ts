import { NextResponse } from 'next/server';
import { getEM } from '@/lib/db';

export async function GET() {
  try {
    const em = await getEM();
    // Simple connection check - try to execute a query
    await em.getConnection().execute('SELECT 1');
    return NextResponse.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    // Return 200 even if DB fails - container is running, just DB issue
    // This allows the container to be marked as healthy for Kubernetes/Docker Swarm
    return NextResponse.json({
      status: 'degraded',
      database: 'disconnected',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString(),
    });
  }
}
