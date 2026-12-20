import { NextResponse } from 'next/server';
import { apiError } from '@/lib/api/errors';
import { checkRateLimit, getClientIp, readBoundedJson } from '@/lib/api/rate-limit';
import { createUserItemSchema } from '@/lib/api/schemas';
import { addUserSpanItem, BriefNotFoundError, DomainRuleError } from '@/lib/db/queries';
import { logger } from '@/lib/logger';

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function POST(request: Request, context: RouteContext): Promise<NextResponse> {
  if (!checkRateLimit(getClientIp(request))) {
    return apiError('RATE_LIMITED', 'Too many requests, please try again shortly.', 429);
  }

  const { slug } = await context.params;
  const bodyResult = await readBoundedJson(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = createUserItemSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Invalid item payload';
    return apiError('VALIDATION_ERROR', message, 400);
  }

  try {
    const brief = await addUserSpanItem(slug, parsed.data);
    return NextResponse.json({ brief }, { status: 201 });
  } catch (err) {
    if (err instanceof BriefNotFoundError) {
      return apiError('NOT_FOUND', err.message, 404);
    }
    if (err instanceof DomainRuleError) {
      return apiError(err.code, err.message, 400);
    }
    logger.error('Failed to add user item', {
      slug,
      error: err instanceof Error ? err.message : 'unknown',
    });
    return apiError('INTERNAL_ERROR', 'Could not save requirement.', 500);
  }
}
