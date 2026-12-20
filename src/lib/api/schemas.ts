import { z } from 'zod';
import { DIMENSION, ITEM_CATEGORY, ITEM_STATUS, MAX_REQUEST_CHARS } from '@/lib/analysis/constants';

export const createBriefSchema = z.object({
  text: z
    .string()
    .max(MAX_REQUEST_CHARS, `Request text must be at most ${MAX_REQUEST_CHARS} characters`)
    .refine((val) => val.trim().length > 0, 'Please paste a client request before reviewing'),
});

export const patchItemSchema = z
  .object({
    status: z.enum([ITEM_STATUS.CONFIRMED, ITEM_STATUS.UNCLEAR, ITEM_STATUS.MISSING]).optional(),
    label: z.string().trim().min(1, 'Label cannot be empty').max(200).optional(),
    dismissed: z.boolean().optional(),
    sourceId: z.string().uuid().optional(),
    quoteStart: z.number().int().min(0).optional(),
    quoteEnd: z.number().int().min(1).optional(),
    quoteText: z.string().min(1).optional(),
  })
  .refine(
    (val) => val.status !== undefined || val.label !== undefined || val.dismissed !== undefined,
    'At least one of status, label, or dismissed must be provided',
  );

export const createUserItemSchema = z.object({
  sourceId: z.string().uuid(),
  quoteStart: z.number().int().min(0),
  quoteEnd: z.number().int().min(1),
  quoteText: z.string().min(1).max(500),
  label: z.string().trim().min(1).max(200),
  category: z
    .enum([
      ITEM_CATEGORY.DELIVERABLE,
      ITEM_CATEGORY.FEATURE,
      ITEM_CATEGORY.QUANTITY,
      ITEM_CATEGORY.DEADLINE,
      ITEM_CATEGORY.BUDGET,
      ITEM_CATEGORY.RESPONSIBILITY,
    ])
    .optional(),
  dimension: z
    .enum([
      DIMENSION.DELIVERABLE,
      DIMENSION.SCOPE,
      DIMENSION.FEATURES,
      DIMENSION.CONTENT,
      DIMENSION.TIMELINE,
      DIMENSION.BUDGET,
      DIMENSION.AUDIENCE,
      DIMENSION.STYLE,
      DIMENSION.REVISIONS,
      DIMENSION.APPROVAL,
      DIMENSION.DONE,
      DIMENSION.QUALITY,
      DIMENSION.PLATFORM,
      DIMENSION.OTHER,
    ])
    .optional(),
});

export const patchQuestionSchema = z
  .object({
    text: z.string().trim().min(1, 'Question text cannot be empty').max(500).optional(),
    asked: z.boolean().optional(),
  })
  .refine(
    (val) => val.text !== undefined || val.asked !== undefined,
    'At least one of text or asked must be provided',
  );
