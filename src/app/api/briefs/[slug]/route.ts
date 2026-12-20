import { NextResponse } from 'next/server';
import { apiError } from '@/lib/api/errors';
import { deleteBriefBySlug, getBriefBySlug } from '@/lib/db/queries';
import { logger } from '@/lib/logger';

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(_request: Request, context: RouteContext): Promise<NextResponse> {
  const { slug } = await context.params;
  if (!slug || slug.length > 64) {
    return apiError('INVALID_SLUG', 'Invalid brief identifier', 400);
  }

  try {
    const brief = await getBriefBySlug(slug);
    if (!brief) {
      return apiError('NOT_FOUND', 'Draft not found', 404);
    }
    return NextResponse.json({ brief });
  } catch (err) {
    logger.error('Failed to load brief', {
      slug,
      error: err instanceof Error ? err.message : 'unknown',
    });
    return apiError('INTERNAL_ERROR', 'Could not load brief draft.', 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext): Promise<NextResponse> {
  const { slug } = await context.params;
  if (!slug || slug.length > 64) {
    return apiError('INVALID_SLUG', 'Invalid brief identifier', 400);
  }

  try {
    const deleted = await deleteBriefBySlug(slug);
    if (!deleted) {
      return apiError('NOT_FOUND', 'Draft not found', 404);
    }
    return NextResponse.json({ deleted: true });
  } catch (err) {
    logger.error('Failed to delete brief', {
      slug,
      error: err instanceof Error ? err.message : 'unknown',
    });
    return apiError('INTERNAL_ERROR', 'Could not delete brief draft.', 500);
  }
}
