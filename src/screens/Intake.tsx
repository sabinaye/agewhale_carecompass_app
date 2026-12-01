import { scrollToTop } from '../components/live';
import { useEffect, useRef, useState } from 'react';
import { FIELDS, optionLabel, questionLabel } from '../config/fields';
import { Field } from '../components/Field';
import { Dialog } from '../components/Dialog';
import { evaluateGates } from '../engine/gates';
import { INTAKE_SCREENS, onContinue, previousScreen, progress, screenDef, screenOfField, screenPath } from '../engine/screens';
import { isSelf, isVisible } from '../engine/visibility';
import { buildPayload } from '../engine/payload';
import { buildPlan, displayName } from '../engine/plan';
import { ScanFlow } from './Scan';
import { OUT_OF_SCOPE_COPY, PERMISSION_BLOCKED_COPY } from '../engine/content';
import { hiddenByChange, useStore } from '../state/store';
import type { Answer, Answers, ScreenId } from '../engine/types';

const DIAG_LABEL = {
  reported_confirmed: 'Reported confirmed diagnosis',
  reported_unconfirmed: 'Reported memory or thinking changes · diagnosis unconfirmed',
  not_established: 'Diagnosis status not established',
};

export function Intake() {
  const { state, dispatch } = useStore();
  const d = state.draft!;
  const a = d.answers;
  const self = isSelf(a);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [clarify, setClarify] = useState<{ messages: string[]; fields: string[] } | null>(null);
  const [pending, setPending] = useState<{ fieldId: string; answer: Answer | null; lost: string[] } | null>(null);
  const [leaving, setLeaving] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
    scrollToTop();
    setErrors({});
    setClarify(null);
  }, [d.screen]);

  const go = (screen: ScreenId, fromReview?: boolean) => dispatch({ type: 'goto', screen, fromReview });

  const change = (fieldId: string, answer: Answer | null) => {
    const lost = hiddenByChange(a, fieldId, answer);
    if (lost.length) setPending({ fieldId, answer, lost });
    else dispatch({ type: 'setAnswer', fieldId, answer });
    if (errors[fieldId]) setErrors((e) => { const n = { ...e }; delete n[fieldId]; return n; });
    setClarify(null);
  };

  const cont = () => {
    const r = onContinue(a, d.screen);
    if (r.kind === 'invalid') {
      setErrors(Object.fromEntries(r.missing.map((f) => [f, 'Please choose an answer. "Not sure" is fine if it applies.'])));
      window.setTimeout(() => {
        document.querySelector<HTMLInputElement>(`[data-field="${r.missing[0]}"] input, [data-field="${r.missing[0]}"] textarea`)?.focus();
      }, 0);
      return;
    }
    if (r.kind === 'clarify') {
      setClarify(r);
      window.setTimeout(() => document.getElementById('clarify')?.focus(), 0);
      return;
    }
    const gateTargets: ScreenId[] = ['F10', 'BLOCKED'];
    if (d.fromReview && !gateTargets.includes(r.to)) go('F08', false);
    else go(r.to);
  };

  const back = () => {
    if (d.screen === 'F10' || d.screen === 'BLOCKED' || d.screen === 'F09') return go(d.screen === 'F09' ? 'F08' : d.screen === 'BLOCKED' ? 'F00P' : 'F05');
    if (d.screen === 'F11') return go('SCAN');
    const p = previousScreen(a, d.screen);
    if (p) go(p); else setLeaving(true);
  };

  const leave = () => {
    setLeaving(false);
    dispatch({ type: 'navigate', route: { name: 'home' } });
  };

  const def = INTAKE_SCREENS.find((s) => s.id === d.screen);
  const prog = def ? progress(a, d.screen) : null;

  return (
    <>
      <header className="topbar intake-bar">
        <button type="button" className="icon-btn" onClick={back} aria-label="Back">‹</button>
        <div className="bar-title">
          {a.Q05?.option_ids?.includes('Q05_O03') && <span className="eyebrow warn-text">Fictional case</span>}
          <span>{def?.id === 'SCAN' ? 'Home scan (optional)' : d.screen === 'F11' ? 'Care plan' : def?.id === 'F08' ? 'Review' : def ? (def.stage === 'Profile' ? 'New care plan' : def.title) : 'Care plan'}</span>
        </div>
        <button type="button" className="icon-btn" onClick={() => setLeaving(true)} aria-label="Leave care plan">✕</button>
      </header>
      {prog && def && def.id !== 'SCAN' && (
        <div className="progress-wrap">
          {prog.step > 0 ? (
            <>
              <p className="progress-label">Step {prog.step} of {prog.total} · {prog.label}</p>
              <div className="segments" role="progressbar" aria-label="Progress" aria-valuemin={1} aria-valuemax={prog.total} aria-valuenow={prog.step} aria-valuetext={`Step ${prog.step} of ${prog.total}: ${prog.label}`}>
                {Array.from({ length: prog.total }, (_, i) => <span key={i} className={i < prog.step ? 'on' : ''} />)}
              </div>
            </>
          ) : (
            <p className="progress-label">{def.id === 'F08' ? <ElapsedLabel /> : 'Optional · not counted in steps'}</p>
          )}
        </div>
      )}
      <main>
        {d.screen === 'BLOCKED' && <Blocked heading={heading} />}
        {d.screen === 'F09' && <OutOfScope heading={heading} />}
        {d.screen === 'F10' && <Safety heading={heading} />}
        {d.screen === 'F11' && <Generating heading={heading} />}
        {d.screen === 'F08' && <Review heading={heading} />}
        {d.screen === 'SCAN' && <ScanFlow intake />}
        {def && !['F08', 'SCAN'].includes(d.screen) && (
          <>
            <h1 tabIndex={-1} ref={heading}>{def.title}</h1>
            {def.proposed && <span className="badge">Proposed design</span>}
            {def.intro && <p className="muted">{def.intro}</p>}
            {d.returning && ['F01', 'F02', 'F04', 'F05'].includes(d.screen) && (
              <div className="banner" role="note">
                <p>Saved information from {d.savedFrom}. Please check it is still correct; goals and today’s safety question are asked again.</p>
              </div>
            )}
            {d.screen === 'F00' && (
              <div className="banner warn" role="note">
                <p><strong>Prototype:</strong> please use a fictional case. Do not enter real personal or health information.</p>
              </div>
            )}
            {clarify && (
              <div className="banner danger" id="clarify" tabIndex={-1} role="alert">
                {clarify.messages.map((m) => <p key={m}>{m}</p>)}
                {clarify.fields.some((f) => screenOfField(f) !== d.screen) && (
                  <div className="row">
                    {Array.from(new Set(clarify.fields.map(screenOfField))).filter((s) => s !== d.screen).map((s) => (
                      <button key={s} type="button" className="small" onClick={() => go(s)}>Edit {screenDef(s).title.toLowerCase()}</button>
                    ))}
                  </div>
                )}
              </div>
            )}
            {def.fields.filter((f) => isVisible(f, a)).map((f) => (
              <Field
                key={f} fieldId={f} answers={a} stash={d.stash} self={self} error={errors[f]} showIds={state.settings.devView}
                onChange={change}
                onRestore={(fid) => dispatch({ type: 'restoreStash', fieldId: fid })}
                onDiscardStash={(fid) => dispatch({ type: 'discardStash', fieldId: fid })}
              />
            ))}
            {d.screen === 'F07' && !['Q21', 'Q22', 'Q23', 'Q24', 'Q25'].some((f) => isVisible(f, a)) && (
              <p className="muted">No optional detail cards apply to your choices. You can add a note below or continue.</p>
            )}
          </>
        )}
        {state.settings.devView && <DevPanel />}
      </main>

      {def && !['F08', 'SCAN'].includes(d.screen) && (
        <div className="actionbar stacked">
          <button type="button" className="primary" onClick={cont}>
            {d.fromReview ? 'Save and return to review' : d.screen === 'F07' ? 'Continue to review' : 'Continue'}
          </button>
          {(d.screen === 'F06' || d.screen === 'F07') && !d.fromReview && (
            <button type="button" className="link center" onClick={() => go('F08')}>{d.screen === 'F06' ? 'Skip optional details' : 'Skip all'}</button>
          )}
        </div>
      )}

      <Dialog
        open={!!pending}
        title="Remove dependent answers?"
        confirmLabel="Change and remove"
        onClose={() => setPending(null)}
        onConfirm={() => {
          if (pending) dispatch({ type: 'setAnswer', fieldId: pending.fieldId, answer: pending.answer });
          setPending(null);
        }}
      >
        <p>This change means these questions no longer apply. Their answers will be removed from your plan:</p>
        <ul>{pending?.lost.map((f) => <li key={f}>{questionLabel(f, self)}</li>)}</ul>
        {pending?.fieldId === 'Q05'
          ? <p>Because permission is not confirmed, these answers are deleted rather than kept.</p>
          : <p>If the questions apply again later, you will be asked to confirm the earlier answers.</p>}
      </Dialog>

      <Dialog open={leaving} title="Leave this care plan?" confirmLabel="Leave" onClose={() => setLeaving(false)} onConfirm={leave}>
        <p>Your answers are kept in memory for this browser session only. You can continue from the Home page.</p>
      </Dialog>
    </>
  );
}

type HeadingRef = { heading: React.RefObject<HTMLHeadingElement> };

function Blocked({ heading }: HeadingRef) {
  const { dispatch } = useStore();
  return (
    <>
      <h1 tabIndex={-1} ref={heading}>Permission needed</h1>
      <div className="banner warn"><p>{PERMISSION_BLOCKED_COPY}</p></div>
      <p className="muted">No health or identifying questions have been asked or saved.</p>
      <div className="row" style={{ flexDirection: 'column' }}>
        <button type="button" className="primary" onClick={() => dispatch({ type: 'navigate', route: { name: 'scenarios' } })}>Try a fictional case</button>
        <button type="button" onClick={() => dispatch({ type: 'navigate', route: { name: 'resources' } })}>Explore resources</button>
        <button type="button" onClick={() => dispatch({ type: 'goto', screen: 'F00P' })}>Change my answer</button>
      </div>
    </>
  );
}

function OutOfScope({ heading }: HeadingRef) {
  const { dispatch } = useStore();
  return (
    <>
      <h1 tabIndex={-1} ref={heading}>Profile saved</h1>
      <div className="banner"><p>{OUT_OF_SCOPE_COPY}</p></div>
      <div className="row" style={{ flexDirection: 'column' }}>
        <button type="button" className="primary" onClick={() => dispatch({ type: 'navigate', route: { name: 'care' } })}>Go to Care Page</button>
        <button type="button" onClick={() => dispatch({ type: 'navigate', route: { name: 'scan' } })}>Scan a room</button>
        <button type="button" onClick={() => dispatch({ type: 'navigate', route: { name: 'resources' } })}>Browse resources</button>
        <button type="button" onClick={() => dispatch({ type: 'navigate', route: { name: 'scenarios' } })}>Try a separate fictional case</button>
      </div>
    </>
  );
}

function Safety({ heading }: HeadingRef) {
  const { state, dispatch } = useStore();
  const a = state.draft!.answers;
  const reasons = evaluateGates(a).safety;
  const why = reasons.map((r) => ({
    Q16_yes: 'You told us there has been a sudden change or an immediate safety concern today.',
    Q16_unsure: 'You told us you are not sure whether there has been a sudden change or immediate safety concern today.',
    Q22_urgent: 'You told us you need help urgently with caregiving.',
    free_text: 'Something you wrote may describe an urgent concern.',
  })[r]);
  const fixScreen: ScreenId = reasons.some((r) => r.startsWith('Q16')) ? 'F05' : 'F07';
  return (
    <>
      <p className="badge danger">Mock escalation state · placeholder wording pending professional sign-off</p>
      <h1 tabIndex={-1} ref={heading}>Please get help now if it is needed</h1>
      <div className="banner danger" role="alert">
        {why.map((w) => <p key={w}>{w}</p>)}
        <p><strong>If someone is in immediate danger or seriously unwell, contact local emergency services now.</strong></p>
        <p>For an urgent concern that is not an emergency, contact the person’s doctor or another appropriate healthcare or social care professional.</p>
      </div>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Support contacts</h2>
        <p className="muted">[Placeholder] Verified Hong Kong support routes will be added after operations and professional approval. This prototype does not contact anyone.</p>
      </div>
      <p>A routine care plan is paused while this concern is current. This app cannot assess whether the situation is safe, and continuing past this screen does not mean it is.</p>
      <div className="row" style={{ flexDirection: 'column' }}>
        <button type="button" onClick={() => dispatch({ type: 'navigate', route: { name: 'home' } })}>Go to Home</button>
        <button type="button" onClick={() => { dispatch({ type: 'saveProfile' }); dispatch({ type: 'navigate', route: { name: 'care' } }); }}>Save profile only</button>
        <button type="button" className="link" onClick={() => dispatch({ type: 'goto', screen: fixScreen })}>I selected this by mistake: correct my answer</button>
      </div>
    </>
  );
}

function Generating({ heading }: HeadingRef) {
  const { state, dispatch } = useStore();
  const d = state.draft!;
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const scanUsed = state.scans.find((s) => s.scan_id === d.scanId) ?? null;
  useEffect(() => {
    setFailed(false);
    const t = window.setTimeout(() => {
      if (state.settings.simulateFailure) { setFailed(true); return; }
      const scan = state.scans.find((s) => s.scan_id === d.scanId) ?? null;
      const plan = buildPlan({ answers: d.answers, scan, now: state.today });
      if (!plan.plan_id) { setFailed(true); return; }
      dispatch({ type: 'storePlan', plan });
    }, 1400);
    return () => window.clearTimeout(t);
  }, [attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <h1 tabIndex={-1} ref={heading}>{failed ? 'Plan could not be created' : `Preparing ${planName(d.answers)} plan`}</h1>
      {!failed ? (
        <>
          <div className="spinner" aria-hidden="true" />
          <ul className="card checklist" role="status">
            <li>✓ Your answers</li>
            <li>{scanUsed ? `✓ ${scanUsed.room} scan (included)` : '– No home scan included'}</li>
            <li>○ Matching approved resources <span className="muted">(not available in this prototype)</span></li>
          </ul>
          <p className="muted">Preliminary guidance. Demonstration content assembled from fixed text; no AI or network is used. It does not replace professional assessment.</p>
          <div className="actionbar"><button type="button" onClick={() => dispatch({ type: 'goto', screen: 'SCAN' })}>Cancel</button></div>
        </>
      ) : (
        <>
          <div className="banner danger" role="alert">
            <p>Something went wrong and no plan was created. Your answers are kept. {state.settings.simulateFailure && '(Simulated failure is switched on in Settings.)'}</p>
          </div>
          <div className="actionbar">
            <button type="button" onClick={() => dispatch({ type: 'goto', screen: 'F08' })}>Back to review</button>
            <button type="button" className="primary" onClick={() => setAttempt((x) => x + 1)}>Try again</button>
          </div>
        </>
      )}
    </>
  );
}

function planName(a: Answers): string {
  const n = displayName(a);
  return n === 'you' ? 'your' : `${n}’s`;
}

function ElapsedLabel() {
  const { state } = useStore();
  const d = state.draft!;
  if (d.source) return <>Review · fictional case loaded</>;
  const mins = Math.max(1, Math.round((Date.now() - d.startedAt) / 60000));
  return <>Review · about {mins} min so far (design target under 5, not a measured claim)</>;
}

function answerText(fieldId: string, ans: Answer | undefined, visible: boolean): string {
  if (!visible) return '';
  if (!ans) return FIELDS[fieldId].requiredness_draft === 'Optional' ? 'Skipped (optional)' : 'Not answered yet';
  if (ans.text !== undefined) return ans.text;
  const labels = (ans.option_ids ?? []).map(optionLabel).join(', ');
  return ans.other_text ? `${labels} (“${ans.other_text}”)` : labels;
}

function Review({ heading }: HeadingRef) {
  const { state, dispatch } = useStore();
  const d = state.draft!;
  const a = d.answers;
  const self = isSelf(a);
  const g = evaluateGates(a);
  const path = screenPath(a).filter((s) => s !== 'F08');
  const recipient = state.recipients.find((r) => r.id === d.recipientId);
  const fictional = recipient ? recipient.case_kind === 'fictional' : a.Q05?.option_ids?.includes('Q05_O03');

  const save = () => {
    dispatch({ type: 'saveProfile' });
    if (g.scope === 'out_of_scope') dispatch({ type: 'goto', screen: 'F09' });
    else dispatch({ type: 'navigate', route: { name: 'care' } });
  };

  return (
    <>
      <h1 tabIndex={-1} ref={heading}>{FIELDS.Q27.label_en}</h1>
      {d.source && <p className="badge">Loaded: {d.source} (fictional)</p>}
      <div className="card">
        <span className="badge">{fictional ? 'Fictional case' : 'Entered case · demo only'}</span>
        {g.scope === 'dementia' && <span className={`badge ${g.diagnosis_status === 'reported_unconfirmed' ? 'warn' : ''}`}>{DIAG_LABEL[g.diagnosis_status]}</span>}
        {g.scope === 'out_of_scope' && <span className="badge warn">Outside March plan scope</span>}
      </div>

      {!g.canGenerate && (
        <div className={`banner ${g.safety.length ? 'danger' : 'warn'}`} role="status">
          <p><strong>{g.blockReason}</strong></p>
          {g.safety.length > 0 && (
            <button type="button" className="small" onClick={() => dispatch({ type: 'goto', screen: 'F10' })}>View safety information</button>
          )}
          {g.contradictions.map((c) => <p key={c.id}>{c.message}</p>)}
          {g.missing.length > 0 && !g.safety.length && (
            <ul>
              {g.missing.map((f) => (
                <li key={f}><button type="button" className="link" onClick={() => dispatch({ type: 'goto', screen: screenOfField(f), fromReview: true })}>{questionLabel(f, self)}</button></li>
              ))}
            </ul>
          )}
        </div>
      )}

      {path.map((s) => {
        const def = screenDef(s);
        const fields = def.fields.filter((f) => isVisible(f, a));
        if (!fields.length) return null;
        return (
          <section className="review-section" key={s} aria-labelledby={`rv-${s}`}>
            <header>
              <h2 id={`rv-${s}`} style={{ margin: 0, fontSize: '1.0625rem' }}>{def.title}{def.optional && <span className="muted"> (optional)</span>}</h2>
              <button type="button" className="small" onClick={() => dispatch({ type: 'goto', screen: s, fromReview: true })} aria-label={`Edit ${def.title}`}>Edit</button>
            </header>
            <dl>
              {fields.map((f) => (
                <div key={f}>
                  <dt>{questionLabel(f, self)}</dt>
                  <dd>{answerText(f, a[f], true)}</dd>
                </div>
              ))}
            </dl>
          </section>
        );
      })}

      {g.scope === 'dementia' && (
        <p className="muted">Next: you can choose to add a home scan. It is optional and your plan works without one.</p>
      )}

      <div className="actionbar stacked">
        {g.scope !== 'out_of_scope' && (
          <button type="button" className="primary" disabled={!g.canGenerate} aria-describedby={!g.canGenerate ? 'gen-why' : undefined}
            onClick={() => dispatch({ type: 'goto', screen: 'SCAN' })}>
            Continue
          </button>
        )}
        {!g.canGenerate && g.scope !== 'out_of_scope' && (
          <p id="gen-why" className="muted" style={{ margin: 0 }}>{g.blockReason}</p>
        )}
        <button type="button" className={g.scope === 'out_of_scope' ? 'primary' : 'link center'} onClick={save}>Save profile only</button>
      </div>
      {state.settings.devView && <DevPanel />}
    </>
  );
}

export function DevPanel() {
  const { state } = useStore();
  const a = state.draft?.answers ?? {};
  const g = evaluateGates(a);
  return (
    <details className="card no-print" style={{ marginTop: '1.5rem' }}>
      <summary><strong>Developer view</strong> · request payload and gates</summary>
      <p className="muted">Wire format per Deliverable 9 §4. Hidden fields are omitted.</p>
      <pre className="meta">{JSON.stringify({ gates: { ...g, missing: g.missing }, path: screenPath(a), stash: Object.keys(state.draft?.stash ?? {}), answers: buildPayload(a) }, null, 1)}</pre>
    </details>
  );
}
