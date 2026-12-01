// Fictional demonstration content. Wording is taken from Deliverable 7 §4–5 example
// plans where it exists. Goals with no D7 fixture text are marked unavailable rather
// than inventing guidance. Nothing here is approved clinical content.

export const MODULE_HEADINGS: Record<string, string> = {
  Q07_O01: 'Understanding the situation',
  Q07_O02: 'Assessment and professional guidance',
  Q07_O03: 'Care services and support',
  Q07_O04: 'Equipment and practical aids',
  Q07_O05: 'Daily care and home safety',
  Q07_O06: 'Family communication and care coordination',
  Q07_O07: 'Financial support and applications',
  Q07_O08: 'Caregiver wellbeing',
  Q07_O09: 'Where to begin',
  Q07_O10: 'Your specific concern',
};

// Draft rule / template associations from D7 §3 and Batch 1 sheet 05, for internal
// traceability only (never displayed as user copy).
export const MODULE_TRACE: Record<string, { rules: string[]; templates: string[] }> = {
  Q07_O01: { rules: ['R05', 'R09'], templates: ['T-12'] },
  Q07_O02: { rules: ['R01', 'R02', 'R03'], templates: ['T-08', 'T-12', 'T-09'] },
  Q07_O03: { rules: ['R04', 'R16'], templates: ['T-11', 'T-35', 'T-19'] },
  Q07_O04: { rules: ['R12', 'R19', 'R22'], templates: ['T-16', 'T-40', 'T-88', 'T-67'] },
  Q07_O05: { rules: ['R06', 'R10', 'R11', 'R12', 'R13'], templates: [] },
  Q07_O06: { rules: ['R15'], templates: ['T-24', 'T-57', 'T-114', 'T-120', 'T-129'] },
  Q07_O07: { rules: ['R17', 'R03'], templates: [] },
  Q07_O08: { rules: ['R14'], templates: ['T-26', 'T-108', 'T-109'] },
  Q07_O09: { rules: ['R23'], templates: [] },
  Q07_O10: { rules: ['R29', 'R25'], templates: [] },
};

export const SUSPECTED_NOTICE =
  'You reported changes in memory or thinking, but a dementia diagnosis has not been confirmed. This plan does not establish a diagnosis. A qualified healthcare professional can help assess these changes.';

// D7 §4 standard footer, verbatim (handoff: use template footer). The prototype itself
// uses fixed demo content; the "AI-generated" chip is marked as simulated in the UI.
export const FOOTER =
  'This AI-generated plan is based on the information you provided and any home scan you chose to include. It is for preliminary caregiving guidance and does not replace professional assessment, diagnosis or treatment. Third-party services and products may change; confirm availability, suitability and eligibility with the provider. You can review and correct your information.';

export const UNAVAILABLE =
  'Demo content unavailable. No reviewed fixture exists for this goal in the prototype, so no guidance is shown. Your goal has been noted, and a professional consultation can help.';

export const PERMISSION_BLOCKED_COPY =
  'Please do not enter another person’s information without appropriate permission or authority. You can explore resources or try a fictional case.';

export const OUT_OF_SCOPE_COPY =
  'Your information has been saved. This testing version currently generates personalised plans only for dementia-related circumstances. You can still explore resources or complete a home scan.';
