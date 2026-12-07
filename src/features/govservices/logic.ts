import type { Json } from '@/lib/database.types';

/** Mirrors private.is_official_url() in the database: https and a gov.in or nic.in domain only. */
const OFFICIAL_URL = /^https:\/\/([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+(gov\.in|nic\.in)(:[0-9]{1,5})?([/?#]\S*)?$/i;

export function isOfficialUrl(value: string | null | undefined): value is string {
  return typeof value === 'string' && value.length <= 500 && OFFICIAL_URL.test(value);
}

export type ChecklistItem = { en: string; hi: string };

/** Reads the required_documents column defensively; anything malformed is skipped. */
export function parseDocuments(value: Json | undefined): ChecklistItem[] {
  if (!Array.isArray(value)) return [];
  const items: ChecklistItem[] = [];
  for (const entry of value) {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) continue;
    const { en, hi } = entry;
    if (typeof en === 'string' && typeof hi === 'string' && en.trim() && hi.trim()) items.push({ en, hi });
  }
  return items;
}

export const STATUSES = ['draft', 'in_review', 'approved', 'published', 'archived'] as const;
export type ServiceStatus = (typeof STATUSES)[number];

export type WorkflowAction = { to: ServiceStatus; key: string; tone: 'primary' | 'neutral' };

/**
 * Which buttons to show. UX only: service_transition() enforces the same rules in the database.
 * Moderators submit and withdraw; admins do everything else.
 */
export function workflowActions(status: ServiceStatus, isAdmin: boolean): WorkflowAction[] {
  const actions: Record<ServiceStatus, (WorkflowAction & { admin: boolean })[]> = {
    draft: [
      { to: 'in_review', key: 'submit', tone: 'primary', admin: false },
      { to: 'archived', key: 'archive', tone: 'neutral', admin: true },
    ],
    in_review: [
      { to: 'approved', key: 'approve', tone: 'primary', admin: true },
      { to: 'draft', key: 'withdraw', tone: 'neutral', admin: false },
      { to: 'archived', key: 'archive', tone: 'neutral', admin: true },
    ],
    approved: [
      { to: 'published', key: 'publish', tone: 'primary', admin: true },
      { to: 'draft', key: 'sendBack', tone: 'neutral', admin: true },
    ],
    published: [
      { to: 'draft', key: 'unpublish', tone: 'neutral', admin: true },
      { to: 'archived', key: 'archive', tone: 'neutral', admin: true },
    ],
    archived: [{ to: 'draft', key: 'restore', tone: 'primary', admin: true }],
  };
  return actions[status].filter((a) => isAdmin || !a.admin).map(({ to, key, tone }) => ({ to, key, tone }));
}

/** Whether the editor form may be used. Mirrors the update policy and the archived guard. */
export function canEdit(status: ServiceStatus, isAdmin: boolean): boolean {
  if (status === 'archived') return false;
  return isAdmin || status === 'draft' || status === 'in_review';
}

/** Maps a database or PostgREST error to a translation key. */
export function serviceErrorKey(error: unknown): string {
  const read = (key: 'code' | 'message') =>
    typeof error === 'object' && error !== null && key in error ? String((error as Record<string, unknown>)[key]) : '';
  const message = read('message');
  if (message === 'incomplete') return 'adminServices.errors.incomplete';
  if (message === 'transition_not_allowed') return 'adminServices.errors.notAllowed';
  if (message === 'archived_read_only') return 'adminServices.errors.archived';
  const code = read('code');
  if (code === '42501') return 'admin.forbidden';
  if (code === '23514' || code === '23505' || code === '22023') return 'adminServices.errors.invalid';
  return 'auth.errors.generic';
}

/** Builds the search-string value, never longer than the database accepts. */
export const cleanTerm = (value: string): string => value.trim().slice(0, 80);
