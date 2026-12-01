// Screen → field mapping. Order follows the approved journey storyboard (A2–B6, C1–C3,
// D1–D5); field placement follows D5 §3 / D9 §5 for fields the storyboard does not show
// (Q06, Q09, Q10, Q14, Q17, Q18, Q21–Q26). See docs/FIELD_CONFIG.md.
import { isVisible, dementiaPath, permissionOk } from './visibility';
import { contradictions, missingRequired, safetyReasons } from './gates';
import { isResolved, optionIds, selected } from './answers';
import type { Answers, ScreenId } from './types';

export interface ScreenDef {
  id: ScreenId;
  storyboard: string;
  title: string;
  stage: string;
  fields: string[];
  optional?: boolean;
  intro?: string;
  proposed?: boolean;
}

export const INTAKE_SCREENS: ScreenDef[] = [
  { id: 'F00', storyboard: 'A2', title: 'Getting started', stage: 'Profile', fields: ['Q01', 'Q02'] },
  { id: 'F00P', storyboard: 'A3', title: 'Before you share health information', stage: 'Profile', fields: ['Q05'],
    intro: 'Answers are used only to prepare this care plan. Employers cannot see individual information. You can edit or delete answers later.' },
  { id: 'F01', storyboard: 'A4', title: 'About the person', stage: 'Profile', fields: ['Q03', 'Q04'],
    intro: 'Age band and district only. No address is needed.' },
  { id: 'F02', storyboard: 'B1', title: 'Your situation', stage: 'Situation', fields: ['Q08', 'Q06', 'Q09', 'Q10'] },
  { id: 'F03', storyboard: 'B2', title: 'Your situation', stage: 'Situation', fields: ['Q07'] },
  { id: 'F04', storyboard: 'B3', title: 'Daily life', stage: 'Daily life', fields: ['Q11', 'Q12', 'Q13', 'Q14'],
    intro: 'Choose what fits best. "Not sure" is always fine.' },
  { id: 'F05', storyboard: 'B4', title: 'Memory and care', stage: 'Memory & care', fields: ['Q15', 'Q16', 'Q17', 'Q18'] },
  { id: 'F06', storyboard: 'B5', title: 'Your priorities', stage: 'Priorities', fields: ['Q19', 'Q20'],
    intro: 'Optional. Choose any, or continue.' },
  { id: 'F07', storyboard: 'B5 (details)', title: 'Optional details', stage: 'Priorities', fields: ['Q21', 'Q22', 'Q23', 'Q24', 'Q25', 'Q26'],
    optional: true, proposed: true, intro: 'Optional. Answer only what is useful, or skip all.' },
  { id: 'F08', storyboard: 'B6', title: 'Review', stage: 'Review', fields: ['Q27'] },
  { id: 'SCAN', storyboard: 'C1–C3', title: 'Home scan (optional)', stage: 'Optional', fields: [], optional: true },
];

export const screenDef = (id: ScreenId) => INTAKE_SCREENS.find((s) => s.id === id)!;

export const screenOfField = (fieldId: string): ScreenId =>
  INTAKE_SCREENS.find((s) => s.fields.includes(fieldId))!.id;

/** Ordered path of screens for the current answers (adaptive). */
export function screenPath(a: Answers): ScreenId[] {
  const path: ScreenId[] = ['F00', 'F00P'];
  if (!permissionOk(a)) return path;
  path.push('F01', 'F02', 'F03');
  if (isResolved(a, 'Q08') && !dementiaPath(a)) return [...path, 'F08'];
  path.push('F04', 'F05', 'F06');
  if (showF07(a)) path.push('F07');
  path.push('F08', 'SCAN');
  return path;
}

/** F07 only when a Q20 topic is chosen or a detail card is directly relevant to a Q07 goal (sheet 04). */
export function showF07(a: Answers): boolean {
  const cards = ['Q21', 'Q22', 'Q23', 'Q24', 'Q25'].some((f) => isVisible(f, a));
  const topic = optionIds(a, 'Q20').some((o) => o !== 'Q20_O06');
  return cards || topic;
}

const CORE_STAGES = ['Profile', 'Situation', 'Daily life', 'Memory & care', 'Priorities'];

/** "Step n of 5 · Stage" for the core path; Review and the scan step are not counted. */
export function progress(a: Answers, current: ScreenId): { step: number; total: number; label: string } {
  const nonDementia = isResolved(a, 'Q08') && !dementiaPath(a);
  const stages = nonDementia ? CORE_STAGES.slice(0, 2) : CORE_STAGES;
  const def = screenDef(current);
  const step = stages.indexOf(def.stage) + 1;
  return { step, total: stages.length, label: def.optional && step ? `${def.stage} · optional` : def.stage };
}

export type ContinueResult =
  | { kind: 'invalid'; missing: string[] }
  | { kind: 'clarify'; messages: string[]; fields: string[] }
  | { kind: 'go'; to: ScreenId };

/** Decide where Continue goes from a screen (D9 §5 exits). */
export function onContinue(a: Answers, from: ScreenId): ContinueResult {
  const def = screenDef(from);
  const missing = missingRequired(a, def.fields);
  if (missing.length) return { kind: 'invalid', missing };

  if (from === 'F00P') {
    if (selected(a, 'Q05', 'Q05_O04')) return { kind: 'go', to: 'BLOCKED' };
    if (!permissionOk(a)) {
      return {
        kind: 'clarify', fields: ['Q01', 'Q05'],
        messages: [
          selected(a, 'Q01', 'Q01_O01')
            ? 'You are planning for yourself. Please choose "I am entering my own information" or "I am using a fictional case".'
            : 'You are planning for someone else. "I am entering my own information" does not fit; please choose the answer that applies.',
        ],
      };
    }
  }
  if (from === 'F03') {
    const c = contradictions(a).filter((x) => x.id === 'Q08_both');
    if (c.length) return { kind: 'clarify', messages: c.map((x) => x.message), fields: ['Q08'] };
  }
  if (from === 'F05') {
    if (safetyReasons(a).some((r) => r.startsWith('Q16'))) return { kind: 'go', to: 'F10' };
    const c = contradictions(a);
    if (c.length) return { kind: 'clarify', messages: c.map((x) => x.message), fields: c.flatMap((x) => x.fields) };
  }
  if (from === 'F07' && safetyReasons(a).length) return { kind: 'go', to: 'F10' };

  const path = screenPath(a);
  const i = path.indexOf(from);
  return { kind: 'go', to: path[i + 1] ?? 'F08' };
}

export function previousScreen(a: Answers, from: ScreenId): ScreenId | null {
  const path = screenPath(a);
  const i = path.indexOf(from);
  return i > 0 ? path[i - 1] : null;
}
