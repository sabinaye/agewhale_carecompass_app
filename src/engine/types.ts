// Wire-level answer contract from Deliverable 9 §4.
export type AnswerState = 'answered' | 'unknown' | 'declined' | 'skipped' | 'not_applicable';

export interface Answer {
  field_id: string;
  state: AnswerState;
  option_ids?: string[];
  other_text?: string | null;
  text?: string;
}

export type Answers = Record<string, Answer>;

export type ScreenId =
  | 'F00' | 'F00P' | 'F01' | 'F02' | 'F03' | 'F04' | 'F05' | 'F06' | 'F07' | 'F08'
  | 'F09' | 'F10' | 'F11' | 'F12' | 'BLOCKED' | 'SCAN';

// Status enum from Deliverable 9 §6.
export type PlanStatus =
  | 'permission_blocked'
  | 'general_scan_only'
  | 'out_of_scope'
  | 'safety_interruption'
  | 'clarification_required'
  | 'partial'
  | 'complete_for_request'
  | 'generation_failed';

export type DiagnosisStatus = 'reported_confirmed' | 'reported_unconfirmed' | 'not_established';

export interface Scan {
  scan_id: string;
  household_id: string;
  room: string;
  captured_at: string; // ISO date
  findings: string[];
  limitations: string;
  fictional: true;
}
