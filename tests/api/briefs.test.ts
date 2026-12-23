import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockCreateBrief, mockGetBrief, mockDeleteBrief, mockUpdateItem, mockUpdateQuestion } =
  vi.hoisted(() => ({
    mockCreateBrief: vi.fn(),
    mockGetBrief: vi.fn(),
    mockDeleteBrief: vi.fn(),
    mockUpdateItem: vi.fn(),
    mockUpdateQuestion: vi.fn(),
  }));

vi.mock('@/lib/db/queries', () => {
  class BriefNotFoundError extends Error {
    constructor(slug: string) {
      super(`Brief not found: ${slug}`);
    }
  }
  class DomainRuleError extends Error {
    constructor(
      public readonly code: string,
      message: string,
    ) {
      super(message);
    }
  }
  return {
    BriefNotFoundError,
    DomainRuleError,
    createBriefFromAnalysis: mockCreateBrief,
    getBriefBySlug: mockGetBrief,
    deleteBriefBySlug: mockDeleteBrief,
    updateBriefItem: mockUpdateItem,
    updateBriefQuestion: mockUpdateQuestion,
    addUserSpanItem: vi.fn(),
    pingDb: vi.fn(async () => true),
  };
});

import { POST as createBrief } from '@/app/api/briefs/route';
import { DELETE as deleteBrief, GET as getBrief } from '@/app/api/briefs/[slug]/route';
import { PATCH as patchItem } from '@/app/api/briefs/[slug]/items/[id]/route';
import { GET as health } from '@/app/api/health/route';
import { formatClientBridgeReply } from '@/lib/brief-format';
import { DomainRuleError } from '@/lib/db/queries';

describe('API handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/health returns ok', async () => {
    const res = await health();
    expect(res.status).toBe(200);
    const data = (await res.json()) as { ok: boolean };
    expect(data.ok).toBe(true);
  });

  it('POST /api/briefs rejects empty text with consistent error shape', async () => {
    const req = new Request('http://localhost/api/briefs', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-real-ip': '10.0.0.1' },
      body: JSON.stringify({ text: '   ' }),
    });
    const res = await createBrief(req);
    expect(res.status).toBe(400);
    const data = (await res.json()) as { error: { code: string; message: string } };
    expect(data.error.code).toBe('VALIDATION_ERROR');
    expect(data.error.message.length).toBeGreaterThan(0);
  });

  it('POST /api/briefs rejects text longer than 6000 characters', async () => {
    const req = new Request('http://localhost/api/briefs', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-real-ip': '10.0.0.2' },
      body: JSON.stringify({ text: 'a'.repeat(6001) }),
    });
    const res = await createBrief(req);
    expect(res.status).toBe(400);
    const data = (await res.json()) as { error: { code: string } };
    expect(data.error.code).toBe('VALIDATION_ERROR');
  });

  it('POST /api/briefs rejects body larger than 20 KB', async () => {
    const req = new Request('http://localhost/api/briefs', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-real-ip': '10.0.0.3' },
      body: JSON.stringify({ text: 'ok', padding: 'x'.repeat(21 * 1024) }),
    });
    const res = await createBrief(req);
    expect(res.status).toBe(413);
    const data = (await res.json()) as { error: { code: string } };
    expect(data.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('POST /api/briefs creates a brief from valid text', async () => {
    mockCreateBrief.mockResolvedValueOnce({ slug: 'test-slug-22chars-0000' });
    const req = new Request('http://localhost/api/briefs', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-real-ip': '10.0.0.4' },
      body: JSON.stringify({ text: 'Build a modern website quickly' }),
    });
    const res = await createBrief(req);
    expect(res.status).toBe(201);
    expect(mockCreateBrief).toHaveBeenCalledTimes(1);
    const callArg = mockCreateBrief.mock.calls[0]?.[0];
    expect(callArg).toBe('Build a modern website quickly');
  });

  it('PATCH /api/briefs/:slug/items/:id surfaces domain error when promoting Missing without span', async () => {
    mockUpdateItem.mockRejectedValueOnce(
      new DomainRuleError('SPAN_REQUIRED', 'Cannot promote without span'),
    );
    const req = new Request('http://localhost/api/briefs/slug/items/id', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'x-real-ip': '10.0.0.5' },
      body: JSON.stringify({ status: 'confirmed' }),
    });
    const res = await patchItem(req, {
      params: Promise.resolve({
        slug: 'slug123456789012345678',
        id: '11111111-1111-4111-8111-111111111111',
      }),
    });
    expect(res.status).toBe(400);
    const data = (await res.json()) as { error: { code: string } };
    expect(data.error.code).toBe('SPAN_REQUIRED');
  });

  it('GET and DELETE /api/briefs/:slug handle missing and present drafts', async () => {
    mockGetBrief.mockResolvedValueOnce(null);
    const missingRes = await getBrief(new Request('http://localhost'), {
      params: Promise.resolve({ slug: 'missing-slug' }),
    });
    expect(missingRes.status).toBe(404);

    mockDeleteBrief.mockResolvedValueOnce(true);
    const deleteRes = await deleteBrief(new Request('http://localhost', { method: 'DELETE' }), {
      params: Promise.resolve({ slug: 'valid-slug' }),
    });
    expect(deleteRes.status).toBe(200);
    expect(await deleteRes.json()).toEqual({ deleted: true });
  });

  it('formatClientBridgeReply includes confirmed items and open questions only', () => {
    const reply = formatClientBridgeReply({
      id: 'b1',
      slug: 'slug',
      createdAt: '2026-12-23T00:00:00.000Z',
      updatedAt: '2026-12-23T00:00:00.000Z',
      versionCount: 1,
      sources: [],
      items: [],
      questions: [
        {
          id: 'q1',
          itemId: null,
          dimension: 'timeline',
          priority: 1,
          text: 'What is the target date?',
          asked: false,
        },
        {
          id: 'q2',
          itemId: null,
          dimension: 'budget',
          priority: 2,
          text: 'Already asked?',
          asked: true,
        },
      ],
      compiled: {
        deliverables: [
          {
            text: 'Website',
            quoteText: 'website',
            quoteStart: 0,
            quoteEnd: 7,
            status: 'confirmed',
            dimension: 'deliverable',
          },
        ],
        requirements: [],
        constraints: [],
        responsibilities: [],
        toBeConfirmed: [],
        checklist: [],
      },
    });
    expect(reply).toContain('Website ("website")');
    expect(reply).toContain('What is the target date?');
    expect(reply).not.toContain('Already asked?');
    expect(reply).toContain('To be confirmed');
  });
});
