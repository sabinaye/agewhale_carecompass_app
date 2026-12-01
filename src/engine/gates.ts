// Gate evaluation in D8 §4 precedence: permission → safety → contradiction → scope.
// Prototype only. These gates mirror the documented behaviour; they are not approved
// clinical triage and must be re-implemented server-side in production (D9 §6).
import { FIELDS, isRequired } from '../config/fields';
import { anySelected, isResolved, optionIds, selected } from './answers';
import { dementiaPath, isVisible, permissionConflict } from './visibility';
import type { Answers, DiagnosisStatus } from './types';

// Prototype keyword flag for free text (S02). Absence of a match is NOT evidence of
// safety; real classification needs reviewed criteria (D8 §3, §7).
const CONCERN_PATTERNS = [
  /sudden/i, /emergenc/i, /missing/i, /can.?t find (him|her|them)/i, /cannot find/i,
  /fell (today|this morning|tonight)/i, /unconscious/i, /not breathing/i, /chest pain/i,
  /\bhurt/i, /injur/i, /danger/i, /unsafe/i, /suicid/i, /\bharm/i, /abuse/i, /violen/i,
  /can.?t cope/i, /cannot cope/i, /urgent/i,
];

export function flaggedFreeText(a: Answers): string | null {
  const texts = [a.Q26?.text, ...Object.values(a).map((x) => x.other_text)].filter(Boolean) as string[];
  for (const t of texts) if (CONCERN_PATTERNS.some((p) => p.test(t))) return t;
  return null;
}

export type SafetyReason = 'Q16_yes' | 'Q16_unsure' | 'Q22_urgent' | 'free_text';

export function safetyReasons(a: Answers): SafetyReason[] {
  const r: SafetyReason[] = [];
  if (isVisible('Q16', a) && selected(a, 'Q16', 'Q16_O01')) r.push('Q16_yes');
  if (isVisible('Q16', a) && selected(a, 'Q16', 'Q16_O03')) r.push('Q16_unsure');
  if (isVisible('Q22', a) && selected(a, 'Q22', 'Q22_O04')) r.push('Q22_urgent');
  if (isVisible('Q26', a) && flaggedFreeText(a)) r.push('free_text');
  return r;
}

export interface Contradiction { id: string; message: string; fields: string[] }

export function contradictions(a: Answers): Contradiction[] {
  const out: Contradiction[] = [];
  if (selected(a, 'Q08', 'Q08_O01') && selected(a, 'Q08', 'Q08_O02')) {
    out.push({
      id: 'Q08_both',
      fields: ['Q08'],
      message:
        'You selected both "diagnosed dementia" and "memory or thinking changes without a confirmed diagnosis". Please choose the one that best describes the current situation.',
    });
  }
  if (isVisible('Q17', a)) {
    if (selected(a, 'Q08', 'Q08_O01') && anySelected(a, 'Q17', ['Q17_O01', 'Q17_O03'])) {
      out.push({
        id: 'Q08_Q17_confirmed_vs_none',
        fields: ['Q08', 'Q17'],
        message:
          'You reported a dementia diagnosis, but the assessment answer says no diagnosis has been confirmed. Please check which answer is correct.',
      });
    }
    if (selected(a, 'Q08', 'Q08_O02') && selected(a, 'Q17', 'Q17_O04')) {
      out.push({
        id: 'Q08_Q17_unconfirmed_vs_confirmed',
        fields: ['Q08', 'Q17'],
        message:
          'You reported changes without a confirmed diagnosis, but the assessment answer says a diagnosis has been confirmed. Please check which answer is correct.',
      });
    }
  }
  return out;
}

export function diagnosisStatus(a: Answers): DiagnosisStatus {
  const c = selected(a, 'Q08', 'Q08_O01');
  const s = selected(a, 'Q08', 'Q08_O02');
  if (c && !s) return 'reported_confirmed';
  if (s && !c) return 'reported_unconfirmed';
  return 'not_established';
}

/** Visible required fields that are not yet resolved. */
export function missingRequired(a: Answers, fieldIds: string[]): string[] {
  return fieldIds.filter((f) => FIELDS[f].control !== 'action' && isVisible(f, a) && isRequired(f) && !isResolved(a, f));
}

export interface GateResult {
  permission: 'pending' | 'ok' | 'blocked' | 'conflict';
  scope: 'pending' | 'dementia' | 'out_of_scope';
  safety: SafetyReason[];
  contradictions: Contradiction[];
  diagnosis_status: DiagnosisStatus;
  missing: string[];
  canGenerate: boolean;
  blockReason: string | null;
}

const ALL_FIELDS = Object.keys(FIELDS);

export function evaluateGates(a: Answers): GateResult {
  const permission = !isResolved(a, 'Q05') || !isResolved(a, 'Q01')
    ? 'pending'
    : selected(a, 'Q05', 'Q05_O04') ? 'blocked'
    : permissionConflict(a) ? 'conflict' : 'ok';
  const scope = permission !== 'ok' || !isResolved(a, 'Q08') ? 'pending' : dementiaPath(a) ? 'dementia' : 'out_of_scope';
  const safety = permission === 'ok' ? safetyReasons(a) : [];
  const contra = permission === 'ok' ? contradictions(a) : [];
  const missing = permission === 'ok' ? missingRequired(a, ALL_FIELDS) : [];
  let blockReason: string | null = null;
  if (permission === 'blocked') blockReason = 'Permission to share this information was not confirmed.';
  else if (permission === 'conflict') blockReason = 'The permission answer needs clarifying.';
  else if (permission === 'pending') blockReason = 'Permission questions are not answered yet.';
  else if (safety.length) blockReason = 'A current safety concern was reported. Routine plan generation is paused.';
  else if (contra.length) blockReason = 'Some answers conflict and need clarifying.';
  else if (scope === 'out_of_scope') blockReason = 'This testing version creates personalised plans only for dementia-related circumstances.';
  else if (scope === 'pending') blockReason = 'Health conditions (Q08) are not answered yet.';
  else if (missing.length) blockReason = 'Some required questions are not answered yet.';
  return {
    permission, scope, safety, contradictions: contra,
    diagnosis_status: diagnosisStatus(a), missing,
    canGenerate: blockReason === null,
    blockReason,
  };
}

export const goalIds = (a: Answers): string[] => optionIds(a, 'Q07');
