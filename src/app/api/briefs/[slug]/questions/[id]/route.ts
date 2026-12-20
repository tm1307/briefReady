import { NextResponse } from 'next/server';
import { z } from 'zod';
import { apiError } from '@/lib/api/errors';
import { checkRateLimit, getClientIp, readBoundedJson } from '@/lib/api/rate-limit';
import { patchQuestionSchema } from '@/lib/api/schemas';
import { BriefNotFoundError, DomainRuleError, updateBriefQuestion } from '@/lib/db/queries';
import { logger } from '@/lib/logger';

interface RouteContext {
  params: Promise<{ slug: string; id: string }>;
}

const uuidSchema = z.string().uuid();

export async function PATCH(request: Request, context: RouteContext): Promise<NextResponse> {
  if (!checkRateLimit(getClientIp(request))) {
    return apiError('RATE_LIMITED', 'Too many requests, please try again shortly.', 429);
  }

  const { slug, id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return apiError('INVALID_ID', 'Invalid question identifier', 400);
  }

  const bodyResult = await readBoundedJson(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = patchQuestionSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Invalid question update';
    return apiError('VALIDATION_ERROR', message, 400);
  }

  try {
    const brief = await updateBriefQuestion(slug, id, parsed.data);
    return NextResponse.json({ brief });
  } catch (err) {
    if (err instanceof BriefNotFoundError) {
      return apiError('NOT_FOUND', err.message, 404);
    }
    if (err instanceof DomainRuleError) {
      const status = err.code === 'QUESTION_NOT_FOUND' ? 404 : 400;
      return apiError(err.code, err.message, status);
    }
    logger.error('Failed to update question', {
      slug,
      id,
      error: err instanceof Error ? err.message : 'unknown',
    });
    return apiError('INTERNAL_ERROR', 'Could not update question.', 500);
  }
}
