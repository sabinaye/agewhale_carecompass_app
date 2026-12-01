import { scrollToTop } from '../components/live';
import { useEffect, useRef, useState } from 'react';
import { ROOMS, ROOM_FINDINGS, SCAN_LIMITATIONS, isStale, type Room } from '../engine/scan';
import { evaluateGates } from '../engine/gates';
import { displayName } from '../engine/plan';
import { useStore } from '../state/store';

type Phase = 'invite' | 'choose' | 'capturing' | 'result';

/**
 * Pathway B (standalone, no profile): general findings only, never a personalised plan.
 * Intake mode (storyboard C1–C3): optional scan before generation, with an explicit
 * include / not-now choice. All screens are "Proposed UI": the real scanner UI was not supplied.
 */
export function ScanFlow({ intake = false }: { intake?: boolean }) {
  const { state, dispatch } = useStore();
  const [phase, setPhase] = useState<Phase>(intake ? 'invite' : 'choose');
  const [room, setRoom] = useState<Room | null>(null);
  const [saved, setSaved] = useState(false);
  const [include, setInclude] = useState<boolean | null>(null);
  const h = useRef<HTMLHeadingElement>(null);
  useEffect(() => { h.current?.focus(); scrollToTop(); }, [phase]);
  useEffect(() => {
    if (phase !== 'capturing') return;
    const t = window.setTimeout(() => setPhase('result'), 1200);
    return () => window.clearTimeout(t);
  }, [phase]);

  const d = state.draft;
  const name = d ? displayName(d.answers) : '';
  const planFor = name === 'you' ? 'your care plan' : `${name}’s care plan`;
  const generate = () => dispatch({ type: 'goto', screen: 'F11' });

  if (intake && d && !evaluateGates(d.answers).canGenerate) {
    return (
      <main>
        <h1 tabIndex={-1} ref={h}>Home scan (optional)</h1>
        <div className="banner warn"><p>{evaluateGates(d.answers).blockReason}</p></div>
        <button type="button" onClick={() => dispatch({ type: 'goto', screen: 'F08' })}>Back to review</button>
      </main>
    );
  }

  if (phase === 'invite' && d) {
    const scans = state.scans.filter((s) => s.household_id === state.household.id);
    const chosen = scans.find((s) => s.scan_id === d.scanId);
    const staleBlock = !!chosen && isStale(chosen, state.today) && !d.staleConfirmed;
    return (
      <main>
        <span className="badge">Proposed UI</span>
        <div className="card hero">
          <div className="hero-icon" aria-hidden="true">◎</div>
          <h1 tabIndex={-1} ref={h}>Add a home safety scan?</h1>
          <p className="muted">Optional. A scan can add room-level findings to {planFor}. Your plan works without one.</p>
        </div>
        <div className="card">
          <ul>
            <li>Takes photos of one room at a time</li>
            <li>Findings are preliminary, not a professional assessment</li>
            <li>You can scan later and regenerate (if available)</li>
          </ul>
        </div>
        <div className="banner warn"><p>Ask permission before photographing someone’s home, and avoid capturing people or documents.</p></div>
        {scans.length > 0 && (
          <fieldset className="card">
            <legend>Or use a saved scan</legend>
            <div className="options">
              {scans.map((s) => (
                <label key={s.scan_id} className={`opt radio${d.scanId === s.scan_id ? ' selected' : ''}`}>
                  <input type="radio" name="saved-scan" checked={d.scanId === s.scan_id} onChange={() => dispatch({ type: 'selectScan', scanId: s.scan_id })} />
                  <span className="ind" aria-hidden="true">{d.scanId === s.scan_id ? '✓' : ''}</span>
                  <span className="lbl">{s.room} · {s.captured_at} <span className="badge">Fictional</span>{isStale(s, state.today) && <span className="badge warn">May be outdated</span>}</span>
                </label>
              ))}
            </div>
            {chosen && isStale(chosen, state.today) && (
              <label className={`opt check${d.staleConfirmed ? ' selected' : ''}`} style={{ marginTop: '0.5rem' }}>
                <input type="checkbox" checked={d.staleConfirmed} onChange={(e) => dispatch({ type: 'selectScan', scanId: chosen.scan_id, staleConfirmed: e.target.checked })} />
                <span className="ind" aria-hidden="true">{d.staleConfirmed ? '✓' : ''}</span>
                <span className="lbl">This scan still reflects the home</span>
              </label>
            )}
            {chosen && (
              <div className="row" style={{ marginTop: '0.75rem' }}>
                <button type="button" onClick={() => dispatch({ type: 'selectScan', scanId: null })}>Clear selection</button>
                <button type="button" className="primary" disabled={staleBlock} onClick={generate}>Generate with this scan</button>
              </div>
            )}
          </fieldset>
        )}
        <div className="actionbar equal">
          <button type="button" className="primary" onClick={() => setPhase('choose')}>Scan a room</button>
          <button type="button" className="primary" onClick={() => { dispatch({ type: 'selectScan', scanId: null }); generate(); }}>Continue without a scan</button>
        </div>
      </main>
    );
  }

  if (phase === 'capturing') {
    return (
      <main>
        <span className="badge">Proposed UI · simulated scan</span>
        <h1 tabIndex={-1} ref={h}>Checking the {room?.toLowerCase()}…</h1>
        <div className="spinner" aria-hidden="true" />
        <p role="status">No camera or image processing is used. Fictional findings are being prepared.</p>
      </main>
    );
  }

  if (phase === 'result' && room) {
    return (
      <main>
        <span className="badge warn">Simulated scan · Proposed UI</span>
        <h1 tabIndex={-1} ref={h}>Scan results</h1>
        <p className="eyebrow">{room} · general findings</p>
        <div className="card">
          <div className="row" style={{ alignItems: 'center' }}>
            <strong style={{ flex: 1 }}>Reference safety score</strong>
            <span className="badge warn">Demo value</span>
          </div>
          <p className="muted" style={{ margin: 0 }}>
            Shown as produced by the existing scanner. Not a clinical measure. This prototype does not calculate a score.
            {!intake && ' Not linked to anyone’s profile.'}
          </p>
        </div>
        {ROOM_FINDINGS[room].map((f) => (
          <div className="card" key={f.finding}>
            <strong>{f.finding}</strong>
            <p className="muted" style={{ margin: 0 }}>General recommendation: {f.general}</p>
          </div>
        ))}
        <p className="muted">{SCAN_LIMITATIONS}</p>

        {intake ? (
          <>
            <fieldset className="card selected-card">
              <legend>Use this scan in {planFor}?</legend>
              <p className="hint">Household scans can inform each person’s plan differently.</p>
              <div className="options seg">
                {[{ v: true, l: 'Yes, include' }, { v: false, l: 'Not now' }].map((o) => (
                  <label key={o.l} className={`opt radio${include === o.v ? ' selected' : ''}`}>
                    <input type="radio" name="include" checked={include === o.v} onChange={() => setInclude(o.v)} />
                    <span className="ind" aria-hidden="true">{include === o.v ? '✓' : ''}</span>
                    <span className="lbl">{o.l}</span>
                  </label>
                ))}
              </div>
              {include === false && <p className="hint" style={{ marginTop: '0.5rem' }}>The scan is kept in the household record but not used in this plan.</p>}
            </fieldset>
            <div className="actionbar">
              <button type="button" className="primary" disabled={include === null}
                onClick={() => {
                  dispatch({ type: 'addScan', room, include: !!include });
                  if (!include) dispatch({ type: 'selectScan', scanId: null });
                  generate();
                }}>
                Generate care plan
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="card selected-card">
              <strong>Want advice for a specific person?</strong>
              <p className="muted">Answer a few questions to get a personalised care plan.</p>
              <button type="button" className="link" onClick={() => {
                if (!saved) dispatch({ type: 'addScan', room });
                dispatch({ type: 'startIntake' });
              }}>Start care plan</button>
              <p className="hint" style={{ margin: 0 }}>The scan is saved to the household so you can choose to include it.</p>
            </div>
            <div className="row" style={{ flexDirection: 'column' }}>
              <button type="button" disabled={saved} onClick={() => { dispatch({ type: 'addScan', room }); setSaved(true); }}>
                {saved ? 'Saved to demo household' : 'Save to demo household'}
              </button>
              <button type="button" onClick={() => { setPhase('choose'); setRoom(null); setSaved(false); }}>Scan another room</button>
            </div>
          </>
        )}
      </main>
    );
  }

  return (
    <main>
      <span className="badge">Proposed UI</span>
      <h1 tabIndex={-1} ref={h}>Scan a room</h1>
      {!intake && <p className="muted">General home safety check. No profile needed. Never required for a care plan.</p>}
      <fieldset>
        <legend>Which room?</legend>
        <div className="options cols-2">
          {ROOMS.map((r) => (
            <label key={r} className={`opt radio${room === r ? ' selected' : ''}`}>
              <input type="radio" name="room" checked={room === r} onChange={() => setRoom(r)} />
              <span className="ind" aria-hidden="true">{room === r ? '✓' : ''}</span>
              <span className="lbl">{r}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="camera" aria-hidden="true">Camera view{room ? ` · ${room.toLowerCase()}` : ''}<br /><span className="muted">Simulated: no camera is used</span></div>
      <p className="muted">Photo 1 of up to 3 · Upload instead (placeholder)</p>
      <div className="actionbar">
        {intake && <button type="button" onClick={() => setPhase('invite')}>Back</button>}
        <button type="button" className="primary" disabled={!room} onClick={() => setPhase('capturing')}>Capture photo</button>
      </div>
    </main>
  );
}
