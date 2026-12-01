import { reducer, initialState, hiddenByChange, type AppState } from '../../src/state/store';
import { makeOptionAnswer, toggleMulti } from '../../src/engine/answers';
import { buildPlan } from '../../src/engine/plan';
import { onContinue, previousScreen } from '../../src/engine/screens';

const run = (s: AppState, ...acts: Parameters<typeof reducer>[1][]) => acts.reduce(reducer, s);
const set = (fieldId: string, ids: string[]) => ({ type: 'setAnswer' as const, fieldId, answer: makeOptionAnswer(fieldId, ids) });

function leeDraft() {
  return run(initialState(), { type: 'loadScenario', id: 'LEE-A' });
}

describe('Answer behaviour', () => {
  it('None / Not sure are exclusive (C15)', () => {
    expect(toggleMulti(['Q08_O01', 'Q08_O03'], 'Q08', 'Q08_O11')).toEqual({ next: ['Q08_O11'], cleared: ['Q08_O01', 'Q08_O03'] });
    expect(toggleMulti(['Q08_O11'], 'Q08', 'Q08_O03').next).toEqual(['Q08_O03']);
    expect(toggleMulti(['Q20_O01'], 'Q20', 'Q20_O06').next).toEqual(['Q20_O06']);
  });

  it('changing Q08 warns about and stashes dependent answers, cascading Q17 → Q18', () => {
    let s = run(initialState(), { type: 'loadScenario', id: 'B' });
    expect(hiddenByChange(s.draft!.answers, 'Q08', makeOptionAnswer('Q08', ['Q08_O05']))).toEqual(
      expect.arrayContaining(['Q11', 'Q15', 'Q16', 'Q17', 'Q18']),
    );
    s = run(s, set('Q08', ['Q08_O05']));
    expect(s.draft!.answers.Q17).toBeUndefined();
    expect(s.draft!.answers.Q18).toBeUndefined();
    expect(s.draft!.stash.Q17).toBeDefined();
    // Restoring the branch does not silently re-apply old answers: they wait in the stash.
    s = run(s, set('Q08', ['Q08_O02']));
    expect(s.draft!.answers.Q17).toBeUndefined();
    s = run(s, { type: 'restoreStash', fieldId: 'Q17' });
    expect(s.draft!.answers.Q17?.option_ids).toEqual(['Q17_O01']);
  });

  it('Q19 resets when its goal is removed from Q07 (AC10)', () => {
    let s = leeDraft();
    expect(s.draft!.answers.Q19?.option_ids).toEqual(['Q07_O05']);
    expect(hiddenByChange(s.draft!.answers, 'Q07', makeOptionAnswer('Q07', ['Q07_O03', 'Q07_O04']))).toContain('Q19');
    s = run(s, set('Q07', ['Q07_O03', 'Q07_O04']));
    expect(s.draft!.answers.Q19).toBeUndefined();
  });

  it('Q05 "No / not sure" deletes everything except Q01 and Q05, including Q02 (C05)', () => {
    let s = leeDraft();
    s = run(s, set('Q05', ['Q05_O04']));
    expect(Object.keys(s.draft!.answers).sort()).toEqual(['Q01', 'Q05']);
    expect(s.draft!.stash).toEqual({});
  });

  it('back navigation keeps answers', () => {
    const s = leeDraft();
    expect(previousScreen(s.draft!.answers, 'F04')).toBe('F03');
    const back = run(s, { type: 'goto', screen: 'F03' }, { type: 'goto', screen: 'F02' });
    expect(back.draft!.answers).toEqual(s.draft!.answers);
  });

  it('review continues to the optional scan step, then generation', () => {
    const s = leeDraft();
    const r = onContinue(s.draft!.answers, 'F07');
    expect(r).toEqual({ kind: 'go', to: 'F08' });
    expect(onContinue(s.draft!.answers, 'F08')).toEqual({ kind: 'go', to: 'SCAN' });
  });
});

describe('Plans', () => {
  it('identical input does not create a duplicate plan; edits make earlier plans historical (C13)', () => {
    let s = leeDraft();
    const plan = buildPlan({ answers: s.draft!.answers, scan: null, now: s.today });
    s = run(s, { type: 'storePlan', plan });
    s = run(s, { type: 'storePlan', plan });
    const r = s.recipients[0];
    expect(r.plans).toHaveLength(1);
    expect(r.updatedSeq).toBe(r.plans[0].seq);
    // Edit diagnosis to none and save: no new plan possible, old plan becomes historical.
    s = run(s, { type: 'editRecipient', id: r.id }, set('Q08', ['Q08_O11']), { type: 'saveProfile' });
    const r2 = s.recipients[0];
    expect(r2.updatedSeq).toBeGreaterThan(r2.plans[0].seq);
    expect(buildPlan({ answers: r2.answers, scan: null }).status).toBe('out_of_scope');
  });

  it('including a new scan from the scan step attaches it to the draft (pathway C)', () => {
    let s = leeDraft();
    s = run(s, { type: 'addScan', room: 'Bathroom', include: true });
    expect(s.draft!.scanId).toBe(s.scans[s.scans.length - 1].scan_id);
    s = run(s, { type: 'addScan', room: 'Kitchen', include: false });
    expect(s.draft!.scanId).not.toBe(s.scans[s.scans.length - 1].scan_id);
  });

  it('loading a fictional case never overwrites an existing person', () => {
    let s = leeDraft();
    s = run(s, { type: 'saveProfile' });
    s = run(s, { type: 'loadScenario', id: 'A' }, { type: 'saveProfile' });
    expect(s.recipients.map((r) => r.label)).toEqual(['Mrs Lee', 'Mrs Chan']);
  });
});
