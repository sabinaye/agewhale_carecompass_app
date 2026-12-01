import { scrollToTop } from '../components/live';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Glyph, type GlyphName } from '../components/Icons';
import logo from '../assets/agewhale-logo.png';
import { optionLabel } from '../config/fields';
import { Dialog } from '../components/Dialog';
import { evaluateGates } from '../engine/gates';
import { isStale } from '../engine/scan';
import { useStore } from '../state/store';

function useFocusHeading() {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => { ref.current?.focus(); scrollToTop(); }, []);
  return ref;
}

/** iOS-style navigation row: tinted icon tile, title, subtitle, chevron. */
function NavRow({ icon, title, sub, onClick, badge }: { icon: GlyphName; title: string; sub: string; onClick?: () => void; badge?: ReactNode }) {
  return (
    <button type="button" className="card entry with-icon nav-row" onClick={onClick} disabled={!onClick}>
      <span className="entry-icon"><Glyph name={icon} size={24} /></span>
      <span className="nav-text"><strong>{title}</strong>{sub}{badge && <span className="nav-badge">{badge}</span>}</span>
      {onClick && <span className="chev"><Glyph name="chevron" size={18} /></span>}
    </button>
  );
}

export function Home() {
  const { state, dispatch } = useStore();
  const h = useFocusHeading();
  const active = state.recipients.find((r) => r.id === state.activeRecipientId);
  return (
    <main className="tab-page">
      <img src={logo} alt="Agewhale" className="home-logo" />
      <h1 tabIndex={-1} ref={h} className="large-title">Home</h1>
      {state.notice && <div className="banner" role="status"><p>{state.notice}</p></div>}
      <div className="card hero-card">
        <p className="eyebrow"><Glyph name="case" size={18} /> Care Compass</p>
        <p className="hero-q">What would you like to do?</p>
        <p className="muted" style={{ margin: 0 }}>Start anywhere. Each option works on its own.</p>
      </div>
      {state.draft && (
        <div className="banner">
          <p>You have an unfinished care plan in this session.</p>
          <div className="row">
            <button type="button" className="primary small" onClick={() => dispatch({ type: 'navigate', route: { name: 'intake' } })}>Continue</button>
            <button type="button" className="small" onClick={() => dispatch({ type: 'discardDraft' })}>Discard</button>
          </div>
        </div>
      )}
      <NavRow icon="sparkle" title="Create a care plan" sub="Answer a few questions · about 5 min (target)" onClick={() => dispatch({ type: 'startIntake' })} />
      <NavRow icon="scan" title="Scan a room" sub="General home safety check · no profile needed" onClick={() => dispatch({ type: 'navigate', route: { name: 'scan' } })} />
      <NavRow icon="books" title="Explore resources" sub="Articles, products and services" onClick={() => dispatch({ type: 'navigate', route: { name: 'resources' } })} />
      {active && (
        <NavRow icon="plan" title={active.label} sub={`Care Page · ${active.plans.length} plan${active.plans.length === 1 ? '' : 's'}`}
          onClick={() => dispatch({ type: 'navigate', route: { name: 'care' } })} />
      )}
      <p className="section-label">Demonstration</p>
      <NavRow icon="people" title="Try a fictional case" sub="Mrs Lee’s three pathways, Examples A–D and validation cases" onClick={() => dispatch({ type: 'navigate', route: { name: 'scenarios' } })} />
      <p className="footnote">March 2027 testing scope: personalised plans for diagnosed dementia, or memory and thinking changes without a confirmed diagnosis. Fictional, not clinically approved.</p>
    </main>
  );
}

export function CarePage() {
  const { state, dispatch } = useStore();
  const h = useFocusHeading();
  const r = state.recipients.find((x) => x.id === state.activeRecipientId) ?? state.recipients[0];
  const scans = state.scans.filter((s) => s.household_id === state.household.id);
  const [showScans, setShowScans] = useState(false);
  return (
    <main className="tab-page">
      <div className="title-row">
        <h1 tabIndex={-1} ref={h} className="large-title">Care Page</h1>
        <button type="button" className="icon-btn glass" aria-label="Add a person" onClick={() => dispatch({ type: 'startIntake' })}><Glyph name="plus" /></button>
      </div>
      {state.notice && <div className="banner" role="status"><p>{state.notice}</p></div>}
      {state.recipients.length > 1 && (
        <fieldset>
          <legend className="section-label">Person</legend>
          <div className="options chips">
            {state.recipients.map((x) => (
              <label key={x.id} className={`opt radio${x.id === r?.id ? ' selected' : ''}`}>
                <input type="radio" name="recipient" checked={x.id === r?.id} onChange={() => dispatch({ type: 'selectRecipient', id: x.id })} />
                <span className="ind" aria-hidden="true">{x.id === r?.id ? '✓' : ''}</span>
                <span className="lbl">{x.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {!r ? (
        <div className="card hero-card">
          <p className="eyebrow"><Glyph name="case" size={18} /> Care Compass</p>
          <p className="hero-q">No one added yet</p>
          <p className="muted">Create a care plan to add the person you care for.</p>
          <button type="button" className="primary" onClick={() => dispatch({ type: 'startIntake' })}>Create a care plan</button>
        </div>
      ) : (
        <RecipientSummary id={r.id} />
      )}
      <NavRow icon="scan" title="Room Scans"
        sub={scans.length ? `${scans.length} saved · tap to ${showScans ? 'hide' : 'review'}` : 'Review previous checks or scan another room'}
        onClick={() => (scans.length ? setShowScans((v) => !v) : dispatch({ type: 'navigate', route: { name: 'scan' } }))} />
      {showScans && (
        <div className="grouped">
          {scans.map((s) => (
            <div className="group-row" key={s.scan_id}>
              <strong>{s.room}</strong> · {s.captured_at} <span className="badge">Fictional</span>
              {isStale(s, state.today) && <span className="badge warn">May be outdated</span>}
              <ul>{s.findings.map((f) => <li key={f}>{f}</li>)}</ul>
            </div>
          ))}
          <button type="button" className="link" onClick={() => dispatch({ type: 'navigate', route: { name: 'scan' } })}>Scan another room</button>
        </div>
      )}
      <NavRow icon="people" title="Your Care Circle" sub="Invite family and caregivers" badge={<span className="badge">Not in this prototype</span>} />
      <p className="footnote">{state.household.name} · single-workspace fallback. Multiple households are not implemented in this prototype.</p>
    </main>
  );
}

function RecipientSummary({ id }: { id: string }) {
  const { state, dispatch } = useStore();
  const r = state.recipients.find((x) => x.id === id)!;
  const g = evaluateGates(r.answers);
  const latest = r.plans[r.plans.length - 1];
  const latestCurrent = latest && r.updatedSeq === latest.seq;
  const status = g.scope === 'out_of_scope' ? 'Profile saved · outside March plan scope'
    : g.diagnosis_status === 'reported_confirmed' ? 'Confirmed diagnosis (reported)'
    : g.diagnosis_status === 'reported_unconfirmed' ? 'Diagnosis unconfirmed (reported)' : 'Diagnosis needs clarifying';
  const where = [r.answers.Q03 && optionLabel(r.answers.Q03.option_ids![0]), r.answers.Q04 && optionLabel(r.answers.Q04.option_ids![0])].filter(Boolean).join(' · ');
  return (
    <>
      <section className="card hero-card recipient" aria-labelledby="rs-h">
        <div className="hero-top">
          <p className="eyebrow"><Glyph name="case" size={18} /> Care Compass</p>
          <button type="button" className="pill" onClick={() => dispatch({ type: 'editRecipient', id: r.id })}><Glyph name="pencil" size={18} /> Edit</button>
        </div>
        <div className="recipient-body">
          <div className="avatar-tile" aria-hidden="true"><span className="avatar" /></div>
          <div>
            <p className="muted" style={{ margin: 0 }}>Care recipient</p>
            <h2 id="rs-h" className="recipient-name">{r.label}</h2>
            <span className="chip">{r.case_kind === 'fictional' ? 'Fictional case' : 'Entered · demo only'}</span>
          </div>
        </div>
        <p className="muted" style={{ margin: '0.75rem 0 0' }}>{[where, status].filter(Boolean).join(' · ')} · updated {r.updated_at}</p>
      </section>
      <p className="section-label">Care plans</p>
      {r.plans.length === 0 && <p className="footnote" style={{ marginTop: 0 }}>No care plan yet.</p>}
      {[...r.plans].reverse().map((p) => (
        <NavRow key={p.seq} icon="plan" title={`Plan v${r.plans.indexOf(p) + 1} · ${p.plan.generated_at}`} sub={p.plan.goalsSummary.join('; ')}
          badge={<>{p === latest && latestCurrent ? <span className="badge ok">Current</span> : <span className="badge warn">Historical</span>}{p.plan.status === 'partial' && <span className="badge warn">Partial</span>}</>}
          onClick={() => dispatch({ type: 'navigate', route: { name: 'plan', recipientId: r.id, seq: p.seq } })} />
      ))}
      <NavRow icon="sparkle" title="Create new plan" sub="Confirm saved details, choose today’s goals" onClick={() => dispatch({ type: 'startIntake', recipientId: r.id })} />
    </>
  );
}

export function Resources() {
  const h = useFocusHeading();
  const [tab, setTab] = useState<'learn' | 'market'>('learn');
  const [info, setInfo] = useState(false);
  return (
    <main className="tab-page">
      <h1 tabIndex={-1} ref={h} className="large-title">Resources</h1>
      <div className="segmented" role="group" aria-label="Resource type">
        <button type="button" aria-pressed={tab === 'learn'} onClick={() => setTab('learn')}>Learn</button>
        <button type="button" aria-pressed={tab === 'market'} onClick={() => setTab('market')}>Products &amp; services</button>
      </div>
      {tab === 'learn' ? (
        <>
          <p className="muted">Educational resources will come from reviewed Agewhale source material. Titles below are placeholders; links are disabled in the demo.</p>
          {['Understanding memory and thinking changes', 'Preparing for a professional assessment', 'Looking after yourself as a caregiver', 'Talking about care as a family'].map((t) => (
            <div className="card" key={t}>
              <strong>{t}</strong>
              <p className="muted" style={{ margin: 0 }}>Placeholder topic · content pending review</p>
            </div>
          ))}
        </>
      ) : (
        <>
          <p className="muted">Browsing is independent of care plans. Named services and products appear only after database review; the cards below are generic visual examples.</p>
          {['Example service listing', 'Example product listing'].map((t) => (
            <div className="card listing" key={t}>
              <span className="badge warn">Example listing — not a recommendation</span>
              <h3>{t}</h3>
              <p className="muted">Fictional placeholder. No provider, price, eligibility or clinical claim is shown.</p>
              <button type="button" className="small" onClick={() => setInfo(true)}>View details</button>
            </div>
          ))}
        </>
      )}
      <Dialog open={info} title="Example listing" onClose={() => setInfo(false)}>
        <p>This is a visual placeholder. No external link is opened and no booking or purchase is possible in this prototype.</p>
      </Dialog>
    </main>
  );
}

export function Settings() {
  const { state, dispatch } = useStore();
  const h = useFocusHeading();
  const [confirmReset, setConfirmReset] = useState(false);
  const s = state.settings;
  const toggle = (label: string, hint: string, key: 'persist' | 'simulateFailure' | 'devView') => (
    <label className={`opt check${s[key] ? ' selected' : ''}`}>
      <input type="checkbox" checked={s[key]} onChange={(e) => dispatch({ type: 'setting', patch: { [key]: e.target.checked } })} />
      <span className="ind" aria-hidden="true">{s[key] ? '✓' : ''}</span>
      <span className="lbl"><strong>{label}</strong><br /><span className="muted">{hint}</span></span>
    </label>
  );
  return (
    <main>
      <h1 tabIndex={-1} ref={h}>Demo settings</h1>
      <fieldset>
        <legend>Text size</legend>
        <div className="options cols-2">
          {[1, 1.15, 1.3, 1.5].map((v) => (
            <label key={v} className={`opt radio${s.textScale === v ? ' selected' : ''}`}>
              <input type="radio" name="ts" checked={s.textScale === v} onChange={() => dispatch({ type: 'setting', patch: { textScale: v } })} />
              <span className="ind" aria-hidden="true">{s.textScale === v ? '✓' : ''}</span>
              <span className="lbl">{Math.round(v * 100)}%</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="options" style={{ marginBottom: '1.5rem' }}>
        {toggle('Keep demo data after reload', 'Off by default. Stores this session in sessionStorage for this tab only. Use fictional data only.', 'persist')}
        {toggle('Simulate plan generation failure', 'Tests the failure and retry state (F11).', 'simulateFailure')}
        {toggle('Developer view', 'Shows question IDs, request payload, gates and internal plan metadata.', 'devView')}
      </div>
      <button type="button" className="danger" onClick={() => setConfirmReset(true)}>Reset all demo data</button>
      <Dialog open={confirmReset} title="Reset all demo data?" confirmLabel="Reset" onClose={() => setConfirmReset(false)}
        onConfirm={() => { setConfirmReset(false); dispatch({ type: 'reset' }); }}>
        <p>This removes all people, answers, plans and scans from this session.</p>
      </Dialog>
    </main>
  );
}
