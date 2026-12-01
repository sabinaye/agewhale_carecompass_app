import { scrollToTop } from '../components/live';
import { useEffect, useRef, useState } from 'react';
import { optionLabel } from '../config/fields';
import { Dialog } from '../components/Dialog';
import { partialNotice } from '../engine/plan';
import { useStore } from '../state/store';

const DIAG = {
  reported_confirmed: 'Confirmed diagnosis (reported)',
  reported_unconfirmed: 'Suspected · diagnosis unconfirmed (reported)',
  not_established: 'Diagnosis not established',
};

export function PlanView({ recipientId, seq }: { recipientId: string; seq: number }) {
  const { state, dispatch } = useStore();
  const r = state.recipients.find((x) => x.id === recipientId);
  const stored = r?.plans.find((p) => p.seq === seq);
  const heading = useRef<HTMLHeadingElement>(null);
  const [dialog, setDialog] = useState<null | 'consult' | 'book' | 'listing'>(null);
  const [regenMsg, setRegenMsg] = useState<string | null>(null);
  useEffect(() => { heading.current?.focus(); scrollToTop(); }, [seq]);

  if (!r || !stored) return <main><h1>Plan not found</h1></main>;
  const p = stored.plan;
  const isCurrent = r.plans[r.plans.length - 1].seq === seq && r.updatedSeq === seq;
  const notice = partialNotice(p);
  const showMeta = state.settings.devView;
  const edit = () => dispatch({ type: 'editRecipient', id: r.id });
  const priority = p.goalsSummary.length > 1 ? p.modules[0]?.goal_id : null;

  const regenerate = () => {
    if (isCurrent) setRegenMsg('Your information has not changed since this plan was created, so regenerating would give the same demonstration content. Edit your information or add a scan first.');
    else edit();
  };

  return (
    <>
      <main>
        {state.notice && <div className="banner" role="status"><p>{state.notice}</p></div>}
        <p className="eyebrow warn-text center">Demonstration content · fictional, not clinically approved</p>
        {!isCurrent && (
          <div className="banner warn" role="note">
            <p><strong>Historical plan.</strong> Created from information as it was on {p.generated_at}. It may not reflect current circumstances.</p>
          </div>
        )}

        {/* 1 Your care plan */}
        <section className="card plan-head" aria-labelledby="plan-title">
          <p className="eyebrow">Your care plan</p>
          <h1 tabIndex={-1} ref={heading} id="plan-title">{p.name === 'you' ? 'You' : p.name}</h1>
          <p className="muted" style={{ margin: '0 0 0.5rem' }}>{p.generated_at} · version {r.plans.findIndex((x) => x.seq === seq) + 1}</p>
          <div>
            <span className="badge" title="Production plans carry this label. This prototype uses fixed demonstration text.">AI-generated (simulated)</span>
            <span className={`badge ${p.diagnosis_status === 'reported_unconfirmed' ? 'warn' : ''}`}>{DIAG[p.diagnosis_status]}</span>
            <span className="badge">{p.scan_included ? 'Scan included' : 'No home scan included'}</span>
            {p.status === 'partial' && <span className="badge warn">Partial plan</span>}
          </div>
        </section>
        {notice && <div className="banner warn"><p>{notice}</p></div>}

        {/* 3 Important safety information: only if triggered, never collapsed, above guidance */}
        {p.safety.length > 0 && (
          <section className="plan-section safety" aria-labelledby="sec-safety">
            <h2 className="head" id="sec-safety" style={{ margin: 0 }}>Important safety information</h2>
            <div className="body">{p.safety.map((s) => <p key={s}>{s}</p>)}</div>
          </section>
        )}

        {/* 2 Situation and priorities */}
        <details className="plan-section" open>
          <summary>Your situation and priorities</summary>
          <div className="body">
            <ul>{p.facts.map((f) => <li key={f}>{f}</li>)}</ul>
            <p><strong>You would like help with:</strong> {p.goalsSummary.join('; ')}.</p>
            {priority && <p><strong>First priority:</strong> {optionLabel(priority)}</p>}
          </div>
        </details>

        {/* 4 Requested guidance: one module per goal, priority first */}
        <h2>Your requested guidance</h2>
        {p.modules.map((m, i) => (
          <details className="plan-section" open key={m.goal_id}>
            <summary>
              {i + 1} · {m.heading}
              {m.goal_id === priority && <span className="badge" style={{ marginLeft: '0.5rem' }}>Priority</span>}
            </summary>
            <div className="body">
              {!m.available && <span className="badge warn">Demo content unavailable</span>}
              {m.cards.length > 0 ? (
                m.cards.map((c) => (
                  <div className="guidance" key={c.title}>
                    <h3>{c.title}</h3>
                    <p className="label">Why this matters for your situation</p>
                    <p>{c.why}</p>
                    <p className="label">What you can do next</p>
                    <ul>{c.steps.map((s) => <li key={s}>{s}</li>)}</ul>
                    {c.fromScan && <p className="muted"><strong>From the scan</strong> · preliminary finding</p>}
                  </div>
                ))
              ) : (
                <>
                  {m.why && <><p className="label">Why this matters for your situation</p><p>{m.why}</p></>}
                  {m.steps.length > 0 && (
                    <>
                      <p className="label">What you can do next</p>
                      <ul>{m.steps.map((s) => <li key={s}>{s}</li>)}</ul>
                    </>
                  )}
                </>
              )}
              {m.notes.map((n) => <p key={n} className="muted">{n}</p>)}
              {m.scanPrompt && isCurrent && (
                <div className="guidance dashed">
                  <p className="muted" style={{ margin: 0 }}>Add a home scan to include room-level findings.</p>
                  <button type="button" className="link" onClick={() => dispatch({ type: 'scanForRecipient', id: r.id })}>Scan a room</button>
                </div>
              )}
              {showMeta && (
                <pre className="meta">{`internal (not user-facing)\ngoal_id: ${m.goal_id}\ndraft rules (disabled): ${m.rule_ids.join(', ')}\ntemplates: ${m.template_ids.join(', ') || '—'}\nevidence: ${m.evidence_field_ids.join(', ')}`}</pre>
              )}
            </div>
          </details>
        ))}

        {/* 5 Related services: only if requested */}
        {p.services && (
          <details className="plan-section" open>
            <summary>Related services</summary>
            <div className="body">
              {p.services.listing ? (
                <div className="guidance listing-card">
                  <span className="badge warn">Fictional demonstration listing</span>
                  <h3>{p.services.listing.name}</h3>
                  <p className="muted" style={{ marginTop: 0 }}>{p.services.listing.provider}</p>
                  <p><strong>Why suggested:</strong> {p.services.listing.why}</p>
                  <p><strong>What to check:</strong> {p.services.listing.check}</p>
                  <div className="row">
                    <button type="button" className="small" onClick={() => setDialog('listing')}>View details</button>
                    <button type="button" className="small" onClick={() => setDialog('book')}>Book · placeholder</button>
                  </div>
                </div>
              ) : (
                <p className="muted">No reliable match to show.</p>
              )}
              <p>{p.services.message}</p>
              <p className="label">What to check with any provider</p>
              <ul>{p.services.checks.map((c) => <li key={c}>{c}</li>)}</ul>
              {p.services.notes.map((n) => <p key={n} className="muted">{n}</p>)}
            </div>
          </details>
        )}

        {/* 6 Related products: only if requested; specific items withheld without fit facts */}
        {p.products && (
          <details className="plan-section" open>
            <summary>Related products</summary>
            <div className="body">
              <p><strong>{p.products.message}</strong></p>
              <ul>{p.products.missingFacts.map((c) => <li key={c}>{c}</li>)}</ul>
              <p className="label">Before choosing equipment, also check</p>
              <ul>{p.products.checks.map((c) => <li key={c}>{c}</li>)}</ul>
              {p.products.notes.map((n) => <p key={n} className="muted">{n}</p>)}
              <button type="button" className="link" onClick={edit}>Edit information</button>
            </div>
          </details>
        )}

        {/* 7 Additional considerations */}
        {p.additional.length > 0 && (
          <details className="plan-section" open>
            <summary>Additional considerations</summary>
            <div className="body">
              <p className="muted">Outside the goals you selected. Optional to explore.</p>
              <ul>{p.additional.map((x) => <li key={x.text}>{x.text}{showMeta && <span className="qid">[{x.rule_ids.join(', ')}]</span>}</li>)}</ul>
            </div>
          </details>
        )}

        {/* 8 Information that could improve this plan */}
        {(p.missing.length > 0 || p.limitations.length > 0) && (
          <details className="plan-section" open>
            <summary>Information that could improve this plan</summary>
            <div className="body">
              <ul>
                {p.missing.map((m) => <li key={m.field_id + m.impact}>{m.impact}</li>)}
                {p.limitations.map((l) => <li key={l}>{l}</li>)}
              </ul>
              <button type="button" className="link" onClick={edit}>Edit information</button>
            </div>
          </details>
        )}

        {/* 9 Next steps and support */}
        <details className="plan-section" open>
          <summary>Next steps and support</summary>
          <div className="body">
            <ol>{p.nextSteps.map((s) => <li key={s}>{s}</li>)}</ol>
            <div className="guidance">
              <h3>Talk to a social worker</h3>
              <button type="button" className="link" onClick={() => setDialog('consult')}>Request a consultation</button>
              <span className="badge warn" style={{ display: 'table' }}>Placeholder in March testing</span>
            </div>
            <p className="muted">{p.footer}</p>
            <div className="row no-print">
              <button type="button" onClick={() => window.print()}>Export PDF*</button>
              <button type="button" onClick={regenerate}>Regenerate*</button>
            </div>
            <p className="muted" style={{ fontSize: '0.8125rem' }}>*Implementation-dependent. In this prototype, Export PDF uses your browser’s print dialog on this device, and Regenerate re-runs the demonstration after you change your information.</p>
            {regenMsg && <div className="banner" role="status"><p>{regenMsg}</p></div>}
          </div>
        </details>

        {showMeta && (
          <details className="card no-print">
            <summary><strong>Developer view</strong> · result envelope</summary>
            <pre className="meta">{JSON.stringify({ ...p, payload: `${p.payload.length} answers` }, null, 1)}</pre>
          </details>
        )}
      </main>
      <Dialog open={dialog === 'consult'} title="Consultation" onClose={() => setDialog(null)}>
        <p>Consultations are <strong>not yet available in this testing version</strong>. No request has been sent.</p>
        <p className="muted">If you need urgent help, contact local emergency services or an appropriate professional directly.</p>
      </Dialog>
      <Dialog open={dialog === 'book'} title="Book (placeholder)" onClose={() => setDialog(null)}>
        <p>Booking is a placeholder. <strong>No reservation has been made</strong> and nothing has been sent to any provider.</p>
      </Dialog>
      <Dialog open={dialog === 'listing'} title="Fictional demonstration listing" onClose={() => setDialog(null)}>
        <p>This listing is fictional and shows the card layout only. It is not a real service and not a recommendation. Real services appear only after database review of coverage, eligibility and availability.</p>
      </Dialog>
    </>
  );
}
