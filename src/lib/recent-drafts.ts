export interface RecentDraft {
  slug: string;
  preview: string;
  createdAt: string;
}

const STORAGE_KEY = 'briefready:recent_drafts';
const MAX_DRAFTS = 5;

export function readRecentDrafts(): RecentDraft[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is RecentDraft =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as RecentDraft).slug === 'string' &&
        typeof (item as RecentDraft).preview === 'string' &&
        typeof (item as RecentDraft).createdAt === 'string',
    );
  } catch {
    return [];
  }
}

export function saveRecentDraft(slug: string, rawText: string): void {
  if (typeof window === 'undefined') return;
  try {
    const cleanPreview = rawText.replace(/\s+/g, ' ').trim().slice(0, 96);
    const existing = readRecentDrafts().filter((d) => d.slug !== slug);
    const next: RecentDraft[] = [
      { slug, preview: cleanPreview || 'Untitled request', createdAt: new Date().toISOString() },
      ...existing,
    ].slice(0, MAX_DRAFTS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function removeRecentDraft(slug: string): void {
  if (typeof window === 'undefined') return;
  try {
    const next = readRecentDrafts().filter((d) => d.slug !== slug);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}
