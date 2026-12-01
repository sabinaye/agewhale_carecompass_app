// Field definitions come verbatim from Care_Compass_09_Draft_Config.json, which was
// diffed against Batch 1 Master sheet 04 (no differences). This file only adds
// presentation metadata the JSON does not carry: exclusivity, answer-state semantics,
// self-planning pronoun adaptations and required flags in machine form.
import raw from './draft-config.json';

export interface FieldOption { id: string; label_en: string }
export interface FieldDef {
  id: string;
  stage: string;
  label_en: string;
  control: 'single' | 'multi' | 'text' | 'action';
  options: FieldOption[];
  helper_or_source_options: string;
  requiredness_draft: string;
  visibility_draft: string;
  data_level: string;
  estimated_seconds: number;
  dynamic_options_from: string | null;
  max_length: number | null;
}

export interface DraftRule { id: string; enabled: boolean; source: Record<string, string> }

export const CONFIG = raw as unknown as {
  version: string;
  production_enabled: boolean;
  note: string;
  fields: FieldDef[];
  rules: DraftRule[];
  validation_cases: Record<string, string>[];
};

export const FIELDS: Record<string, FieldDef> = Object.fromEntries(CONFIG.fields.map((f) => [f.id, f]));

export function optionLabel(optionId: string): string {
  if (optionId === 'Q19_UNKNOWN') return 'Not sure';
  const fieldId = optionId.slice(0, 3);
  return FIELDS[fieldId]?.options.find((o) => o.id === optionId)?.label_en ?? optionId;
}

// "Answer or unsure" and "Required" fields must be answered (an unsure option counts).
export function isRequired(fieldId: string): boolean {
  const r = FIELDS[fieldId].requiredness_draft.toLowerCase();
  return r.startsWith('required') || r === 'answer or unsure';
}

// None / Not sure / Prefer not to say / Not applicable are exclusive against substantive
// options (D5 §4, D9 §4). Q20 "No, continue" is exclusive. Q07 "Not sure where to start"
// may coexist with goals (D9 proposed default).
export const EXCLUSIVE: Record<string, string[]> = {
  Q08: ['Q08_O11', 'Q08_O12'],
  Q10: ['Q10_O08', 'Q10_O09'],
  Q12: ['Q12_O08', 'Q12_O09'],
  Q14: ['Q14_O03', 'Q14_O04'],
  Q15: ['Q15_O09', 'Q15_O10'],
  Q18: ['Q18_O05', 'Q18_O06'],
  Q20: ['Q20_O06'],
  Q21: ['Q21_O06', 'Q21_O07'],
  Q23: ['Q23_O07'],
  Q24: ['Q24_O10'],
  Q25: ['Q25_O07', 'Q25_O08'],
};

// Options that map to a non-"answered" wire state. Explicit negatives (e.g. Q13 No,
// None known) stay "answered".
const UNKNOWN_LABELS = ['Not sure'];
const DECLINED_LABELS = ['Prefer not to say'];
const NA_LABELS = ['Not applicable'];

export function stateForOptions(fieldId: string, optionIds: string[]): 'answered' | 'unknown' | 'declined' | 'not_applicable' {
  if (optionIds.length !== 1) return 'answered';
  const label = optionLabel(optionIds[0]);
  if (fieldId !== 'Q05' && UNKNOWN_LABELS.includes(label)) return 'unknown';
  if (optionIds[0] === 'Q19_UNKNOWN') return 'unknown';
  if (DECLINED_LABELS.includes(label)) return 'declined';
  if (NA_LABELS.includes(label)) return 'not_applicable';
  return 'answered';
}

export function isOtherOption(optionId: string): boolean {
  return optionLabel(optionId) === 'Other';
}
export const OTHER_MAX = 250; // D9 §4 proposed cap, pending product approval

// Pronoun adaptation for self-planning (Q01 = Myself). Meaning unchanged; option labels
// are not altered. Logged in docs/DEVIATIONS.md.
export const SELF_LABELS: Record<string, string> = {
  Q02: 'What would you like us to call you in the app?',
  Q03: 'What is your age group?',
  Q04: 'Where do you live?',
  Q09: 'What is your current living arrangement?',
  Q10: 'What support do you currently receive?',
  Q11: 'How do you usually move around?',
  Q12: 'Which everyday activities do you need help with?',
  Q13: 'Have you fallen in the past 12 months?',
};

export function questionLabel(fieldId: string, isSelf: boolean): string {
  return (isSelf && SELF_LABELS[fieldId]) || FIELDS[fieldId].label_en;
}

// Helper hints shown under a question. Text comes from the JSON helper column where it
// is helper text rather than an option list.
// Extra hint copy from the Care Compass storyboard (proposed UI, not workbook wording).
const EXTRA_HINTS: Record<string, string> = {
  Q05: '“No / not sure” stops sensitive questions. You can still explore resources or try a fictional case.',
  Q08: 'Select all that apply. Why we ask: March plans are dementia-focused. Other conditions help tailor advice but do not create separate treatment plans.',
  Q16: '“Yes” or “Not sure” shows urgent help guidance first.',
};

export function helperText(fieldId: string): string | null {
  if (EXTRA_HINTS[fieldId]) return EXTRA_HINTS[fieldId];
  const f = FIELDS[fieldId];
  if (f.control === 'text') return f.helper_or_source_options;
  if (f.control === 'multi') return 'Select all that apply.';
  return null;
}
