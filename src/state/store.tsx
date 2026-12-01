import { createContext, useContext, useEffect, useReducer, type Dispatch, type ReactNode } from 'react';
import { isResolved, optionIds } from '../engine/answers';
import { isVisible } from '../engine/visibility';
import { displayName, type Plan } from '../engine/plan';
import { simulateScan, type Room } from '../engine/scan';
import { evaluateGates } from '../engine/gates';
import type { Answer, Answers, Scan, ScreenId } from '../engine/types';
import { SCENARIOS, answersFrom, CASE_FIXTURES } from '../fixtures/scenarios';

export interface StoredPlan { plan: Plan; seq: number; answers: Answers }
export interface Recipient {
  id: string;
  case_kind: 'fictional' | 'entered';
  label: string;
  answers: Answers;
  updated_at: string;
  updatedSeq: number;
  plans: StoredPlan[];
}
export interface Draft {
  recipientId: string | null;
  answers: Answers;
  stash: Answers;
  screen: ScreenId;
  returning: boolean;
  savedFrom: string | null;
  fromReview: boolean;
  scanId: string | null;
  staleConfirmed: boolean;
  source: string | null; // scenario label, if loaded from a fixture
  startedAt: number;
}
export type Route =
  | { name: 'home' } | { name: 'care' } | { name: 'resources' } | { name: 'scan' }
  | { name: 'intake' } | { name: 'plan'; recipientId: string; seq: number }
  | { name: 'scenarios' } | { name: 'tests' } | { name: 'settings' };

export interface Settings { persist: boolean; simulateFailure: boolean; textScale: number; devView: boolean }

export interface AppState {
  household: { id: string; name: string };
  recipients: Recipient[];
  activeRecipientId: string | null;
  scans: Scan[];
  seq: number;
  draft: Draft | null;
  route: Route;
  settings: Settings;
  today: string;
  notice: string | null;
}

// Profile fields reused on return visits (D8 §3 input groups). Q05 is per-session consent.
export const PROFILE_FIELDS = ['Q01', 'Q02', 'Q03', 'Q04', 'Q08', 'Q09', 'Q10', 'Q11', 'Q12', 'Q13', 'Q14', 'Q15', 'Q17'];

const today = () => new Date().toISOString().slice(0, 10);

export function initialState(): AppState {
  return {
    household: { id: 'hh_demo', name: 'Demo household' },
    recipients: [], activeRecipientId: null, scans: [], seq: 1, draft: null,
    route: { name: 'home' },
    settings: { persist: false, simulateFailure: false, textScale: 1, devView: false },
    today: today(), notice: null,
  };
}

export type Action =
  | { type: 'navigate'; route: Route }
  | { type: 'startIntake'; recipientId?: string }
  | { type: 'loadScenario'; id: string }
  | { type: 'loadCase'; id: string }
  | { type: 'setAnswer'; fieldId: string; answer: Answer | null }
  | { type: 'restoreStash'; fieldId: string }
  | { type: 'discardStash'; fieldId: string }
  | { type: 'goto'; screen: ScreenId; fromReview?: boolean }
  | { type: 'selectScan'; scanId: string | null; staleConfirmed?: boolean }
  | { type: 'saveProfile' }
  | { type: 'storePlan'; plan: Plan }
  | { type: 'addScan'; room: Room; include?: boolean }
  | { type: 'scanForRecipient'; id: string }
  | { type: 'selectRecipient'; id: string }
  | { type: 'editRecipient'; id: string }
  | { type: 'discardDraft' }
  | { type: 'setting'; patch: Partial<Settings> }
  | { type: 'notice'; text: string | null }
  | { type: 'reset' };

/** Fields that would become hidden (and are currently answered) if `answer` were applied. */
export function hiddenByChange(a: Answers, fieldId: string, answer: Answer | null): string[] {
  if (fieldId === 'Q05' && answer?.option_ids?.includes('Q05_O04'))
    return Object.keys(a).filter((f) => !['Q01', 'Q05'].includes(f) && isResolved(a, f));
  const { kept } = cascade(applyRaw(a, fieldId, answer));
  const lost = Object.keys(a).filter((f) => f !== fieldId && isResolved(a, f) && !kept[f]);
  const q19 = optionIds(a, 'Q19')[0];
  if (fieldId === 'Q07' && kept.Q19 && q19 !== 'Q19_UNKNOWN' && !(answer?.option_ids ?? []).includes(q19)) lost.push('Q19');
  return lost;
}

/** Remove answers whose fields are no longer visible, repeating until stable (Q18 depends on Q17). */
function cascade(a: Answers): { kept: Answers; hidden: Answers } {
  const kept = { ...a };
  const hidden: Answers = {};
  let changed = true;
  while (changed) {
    changed = false;
    for (const f of Object.keys(kept)) {
      if (!isVisible(f, kept)) {
        hidden[f] = kept[f];
        delete kept[f];
        changed = true;
      }
    }
  }
  return { kept, hidden };
}

function applyRaw(a: Answers, fieldId: string, answer: Answer | null): Answers {
  const next = { ...a };
  if (answer) next[fieldId] = answer; else delete next[fieldId];
  return next;
}

/** Apply an answer, moving newly hidden answers to the stash (D5 §4). Consent denial purges. */
function applyAnswer(d: Draft, fieldId: string, answer: Answer | null): Draft {
  let answers = applyRaw(d.answers, fieldId, answer);
  let stash = { ...d.stash };
  delete stash[fieldId];
  if (fieldId === 'Q05' && answer?.option_ids?.includes('Q05_O04')) {
    // No/not sure: do not retain sensitive information anywhere in the draft.
    const keep: Answers = {};
    for (const f of ['Q01', 'Q05']) if (answers[f]) keep[f] = answers[f];
    return { ...d, answers: keep, stash: {}, scanId: null };
  }
  const { kept, hidden } = cascade(answers);
  answers = kept;
  stash = { ...stash, ...hidden };
  // Q19 mirrors Q07; reset if its goal was removed.
  const q19 = optionIds(answers, 'Q19')[0];
  if (q19 && q19 !== 'Q19_UNKNOWN' && !optionIds(answers, 'Q07').includes(q19)) {
    answers = { ...answers };
    delete answers.Q19;
    delete stash.Q19;
  }
  return { ...d, answers, stash };
}

function newDraft(partial: Partial<Draft>): Draft {
  return {
    recipientId: null, answers: {}, stash: {}, screen: 'F00', returning: false, savedFrom: null,
    fromReview: false, scanId: null, staleConfirmed: false, source: null, startedAt: Date.now(), ...partial,
  };
}

function entryScreen(a: Answers): ScreenId {
  const g = evaluateGates(a);
  if (g.permission === 'blocked') return 'BLOCKED';
  if (g.safety.length) return 'F10';
  return 'F08';
}

function commitDraft(s: AppState): { state: AppState; recipientId: string } {
  const d = s.draft!;
  const seq = s.seq + 1;
  const snapshot = { ...d.answers };
  if (d.recipientId) {
    const recipients = s.recipients.map((r) =>
      r.id === d.recipientId ? { ...r, answers: snapshot, label: displayName(snapshot), updated_at: s.today, updatedSeq: seq } : r,
    );
    return { state: { ...s, recipients, seq, activeRecipientId: d.recipientId }, recipientId: d.recipientId };
  }
  const id = `rec_${seq}`;
  const r: Recipient = {
    id,
    case_kind: snapshot.Q05?.option_ids?.includes('Q05_O03') ? 'fictional' : 'entered',
    label: displayName(snapshot), answers: snapshot, updated_at: s.today, updatedSeq: seq, plans: [],
  };
  return {
    state: { ...s, recipients: [...s.recipients, r], seq, activeRecipientId: id, draft: { ...d, recipientId: id } },
    recipientId: id,
  };
}

export function reducer(s: AppState, act: Action): AppState {
  switch (act.type) {
    case 'navigate':
      return { ...s, route: act.route, notice: null };
    case 'startIntake': {
      const r = s.recipients.find((x) => x.id === act.recipientId);
      if (!r) return { ...s, draft: newDraft({}), route: { name: 'intake' } };
      const answers: Answers = {};
      for (const f of PROFILE_FIELDS) if (r.answers[f]) answers[f] = r.answers[f];
      return {
        ...s, route: { name: 'intake' },
        draft: newDraft({ recipientId: r.id, answers, returning: true, savedFrom: r.updated_at }),
      };
    }
    case 'editRecipient': {
      const r = s.recipients.find((x) => x.id === act.id)!;
      return { ...s, route: { name: 'intake' }, draft: newDraft({ recipientId: r.id, answers: { ...r.answers }, screen: 'F08', savedFrom: r.updated_at }) };
    }
    case 'loadScenario': {
      const sc = SCENARIOS.find((x) => x.id === act.id)!;
      const answers = answersFrom(sc.spec);
      let scans = s.scans;
      let scanId: string | null = null;
      let seq = s.seq;
      if (sc.scanRoom) {
        seq += 1;
        const d = new Date(Date.parse(s.today) - 11 * 86_400_000).toISOString().slice(0, 10);
        const scan = simulateScan(sc.scanRoom, s.household.id, d, seq);
        scans = [...scans, scan];
        scanId = scan.scan_id;
      }
      return {
        ...s, scans, seq, route: { name: 'intake' },
        draft: newDraft({ answers, screen: entryScreen(answers), scanId, source: sc.title }),
      };
    }
    case 'loadCase': {
      const fx = CASE_FIXTURES[act.id];
      if (fx.scanOnly) return { ...s, route: { name: 'scan' } };
      const answers = answersFrom(fx.spec);
      return { ...s, route: { name: 'intake' }, draft: newDraft({ answers, screen: entryScreen(answers), source: `Validation case ${act.id}` }) };
    }
    case 'setAnswer':
      return s.draft ? { ...s, draft: applyAnswer(s.draft, act.fieldId, act.answer) } : s;
    case 'restoreStash': {
      if (!s.draft) return s;
      const ans = s.draft.stash[act.fieldId];
      return ans ? { ...s, draft: applyAnswer(s.draft, act.fieldId, ans) } : s;
    }
    case 'discardStash': {
      if (!s.draft) return s;
      const stash = { ...s.draft.stash };
      delete stash[act.fieldId];
      return { ...s, draft: { ...s.draft, stash } };
    }
    case 'goto':
      return s.draft
        ? { ...s, draft: { ...s.draft, screen: act.screen, fromReview: act.fromReview ?? s.draft.fromReview } }
        : s;
    case 'selectScan':
      return s.draft ? { ...s, draft: { ...s.draft, scanId: act.scanId, staleConfirmed: act.staleConfirmed ?? false } } : s;
    case 'saveProfile': {
      if (!s.draft) return s;
      const { state } = commitDraft(s);
      return { ...state, notice: 'Profile saved for this session.' };
    }
    case 'storePlan': {
      if (!s.draft) return s;
      const { state, recipientId } = commitDraft(s);
      const r = state.recipients.find((x) => x.id === recipientId)!;
      const latest = r.plans[r.plans.length - 1];
      // Idempotency: identical input does not create a duplicate plan.
      if (latest && latest.plan.input_hash === act.plan.input_hash) {
        const recipients = state.recipients.map((x) => (x.id === recipientId ? { ...x, updatedSeq: latest.seq } : x));
        return { ...state, recipients, route: { name: 'plan', recipientId, seq: latest.seq }, notice: 'Your information has not changed, so the existing plan is shown (no duplicate created).' };
      }
      const seq = state.seq + 1;
      const recipients = state.recipients.map((x) =>
        x.id === recipientId ? { ...x, updatedSeq: seq, plans: [...x.plans, { plan: act.plan, seq, answers: { ...state.draft!.answers } }] } : x,
      );
      return { ...state, seq, recipients, route: { name: 'plan', recipientId, seq } };
    }
    case 'addScan': {
      const seq = s.seq + 1;
      const scan = simulateScan(act.room, s.household.id, s.today, seq);
      const draft = act.include && s.draft ? { ...s.draft, scanId: scan.scan_id, staleConfirmed: false } : s.draft;
      return { ...s, seq, draft, scans: [...s.scans, scan], notice: 'Scan saved to the demo household.' };
    }
    case 'scanForRecipient': {
      // Pathway A → C: add a scan to an existing profile, then regenerate via the scan step.
      const r = s.recipients.find((x) => x.id === act.id)!;
      return { ...s, route: { name: 'intake' }, draft: newDraft({ recipientId: r.id, answers: { ...r.answers }, screen: 'SCAN', savedFrom: r.updated_at }) };
    }
    case 'selectRecipient':
      return { ...s, activeRecipientId: act.id };
    case 'discardDraft':
      return { ...s, draft: null };
    case 'setting':
      return { ...s, settings: { ...s.settings, ...act.patch } };
    case 'notice':
      return { ...s, notice: act.text };
    case 'reset':
      try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* storage unavailable */ }
      return { ...initialState(), settings: { ...initialState().settings, textScale: s.settings.textScale } };
  }
}

const STORAGE_KEY = 'care-compass-demo-session';

function loadPersisted(): AppState {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed.settings?.persist) return { ...parsed, today: today() };
    }
  } catch { /* storage unavailable or corrupt: start fresh */ }
  return initialState();
}

const Ctx = createContext<{ state: AppState; dispatch: Dispatch<Action> } | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadPersisted);
  useEffect(() => {
    try {
      if (state.settings.persist) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      else sessionStorage.removeItem(STORAGE_KEY);
    } catch { /* storage unavailable */ }
  }, [state]);
  useEffect(() => {
    document.documentElement.style.fontSize = `${state.settings.textScale * 100}%`;
  }, [state.settings.textScale]);
  return <Ctx.Provider value={{ state, dispatch }}>{children}</Ctx.Provider>;
}

export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useStore outside provider');
  return c;
}
