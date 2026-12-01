import { FIELDS } from '../config/fields';
import { isResolved } from './answers';
import { isVisible } from './visibility';
import type { Answer, Answers } from './types';

/**
 * D9 §4 wire representation: one entry per visible field. Hidden fields are omitted
 * (not treated as negative); visible optional fields left blank are sent as skipped.
 */
export function buildPayload(a: Answers): Answer[] {
  return Object.keys(FIELDS)
    .filter((f) => FIELDS[f].control !== 'action' && isVisible(f, a))
    .map((f) => (isResolved(a, f) ? a[f] : { field_id: f, state: 'skipped' as const }));
}

/** Small deterministic hash (FNV-1a) used for demo IDs and idempotency. */
export function hash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export const payloadHash = (a: Answers, scanId: string | null): string =>
  hash(JSON.stringify({ answers: buildPayload(a), scanId }));
