import { EXCLUSIVE, stateForOptions } from '../config/fields';
import type { Answer, Answers } from './types';

export const selected = (a: Answers, fieldId: string, optionId: string): boolean =>
  !!a[fieldId]?.option_ids?.includes(optionId);

export const anySelected = (a: Answers, fieldId: string, optionIds: string[]): boolean =>
  optionIds.some((o) => selected(a, fieldId, o));

export const optionIds = (a: Answers, fieldId: string): string[] => a[fieldId]?.option_ids ?? [];

/** A field counts as resolved if it holds any non-skipped value (including unknown). */
export function isResolved(a: Answers, fieldId: string): boolean {
  const ans = a[fieldId];
  if (!ans || ans.state === 'skipped') return false;
  if (ans.text !== undefined) return ans.text.trim().length > 0;
  return (ans.option_ids?.length ?? 0) > 0;
}

/** Toggle an option in a multi-select, enforcing exclusive options. */
export function toggleMulti(current: string[], fieldId: string, optionId: string): { next: string[]; cleared: string[] } {
  const exclusive = EXCLUSIVE[fieldId] ?? [];
  if (current.includes(optionId)) return { next: current.filter((o) => o !== optionId), cleared: [] };
  if (exclusive.includes(optionId)) return { next: [optionId], cleared: current };
  const cleared = current.filter((o) => exclusive.includes(o));
  return { next: [...current.filter((o) => !exclusive.includes(o)), optionId], cleared };
}

export function makeOptionAnswer(fieldId: string, ids: string[], otherText: string | null = null): Answer | null {
  if (ids.length === 0) return null;
  return { field_id: fieldId, state: stateForOptions(fieldId, ids), option_ids: ids, other_text: otherText };
}

export function makeTextAnswer(fieldId: string, text: string, max: number): Answer | null {
  const t = text.slice(0, max);
  if (!t.trim()) return null;
  return { field_id: fieldId, state: 'answered', text: t };
}
