import { NextResponse } from 'next/server';
import { analyzeText } from '@/lib/analysis';
import { apiError } from '@/lib/api/errors';
import { checkRateLimit, getClientIp, readBoundedJson } from '@/lib/api/rate-limit';
import { createBriefSchema } from '@/lib/api/schemas';
import { createBriefFromAnalysis } from '@/lib/db/queries';
import { logger } from '@/lib/logger';

export async function POST(request: Request): Promise<NextResponse> {
  if (!checkRateLimit(getClientIp(request))) {
    return apiError('RATE_LIMITED', 'Too many requests, please try again shortly.', 429);
  }

  const bodyResult = await readBoundedJson(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = createBriefSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Invalid request input';
    return apiError('VALIDATION_ERROR', message, 400);
  }

  const analysis = analyzeText(parsed.data.text);

  try {
    const brief = await createBriefFromAnalysis(parsed.data.text, analysis);
    return NextResponse.json(
      {
        brief,
        rejected: analysis.rejected,
      },
      { status: 201 },
    );
  } catch (err) {
    logger.error('Failed to create brief', {
      error: err instanceof Error ? err.message : 'unknown',
    });
    return apiError('INTERNAL_ERROR', 'Could not save brief draft.', 500);
  }
}
