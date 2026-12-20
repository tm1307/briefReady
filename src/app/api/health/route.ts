import { NextResponse } from 'next/server';
import { pingDb } from '@/lib/db/queries';
import { logger } from '@/lib/logger';

export async function GET(): Promise<NextResponse> {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ ok: true, db: 'unconfigured' });
  }
  try {
    await pingDb();
    return NextResponse.json({ ok: true, db: 'connected' });
  } catch (err) {
    logger.error('Healthcheck DB ping failed', {
      error: err instanceof Error ? err.message : 'unknown',
    });
    return NextResponse.json({ ok: false, db: 'error' }, { status: 503 });
  }
}
