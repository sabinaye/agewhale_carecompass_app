import { scrollToTop } from '../components/live';
import { useEffect, useMemo, useRef } from 'react';
import { CONFIG } from '../config/fields';
import { SCENARIOS, CASE_FIXTURES } from '../fixtures/scenarios';
import { runAllCases } from '../fixtures/cases';
import { useStore } from '../state/store';

export function Scenarios() {
  const { dispatch } = useStore();
  const h = useRef<HTMLHeadingElement>(null);
  useEffect(() => { h.current?.focus(); scrollToTop(); }, []);
  return (
    <main>
      <h1 tabIndex={-1} ref={h}>Fictional cases</h1>
      <p className="muted">Loading a case creates a new fictional person when saved; it never overwrites an existing one. All answers stay editable from the review screen.</p>
      <h2>Three valid pathways · Mrs Lee</h2>
      <p className="muted">Two independent inputs, three outcomes. Either input can come first.</p>
      {SCENARIOS.filter((s) => s.id.startsWith('LEE')).map((s) => (
        <button key={s.id} type="button" className="card entry" onClick={() => dispatch({ type: 'loadScenario', id: s.id })}>
          <strong>{s.title}</strong>
          {s.summary}
        </button>
      ))}
      <button type="button" className="card entry" onClick={() => dispatch({ type: 'navigate', route: { name: 'scan' } })}>
        <strong>Home scan only (pathway B)</strong>
        General findings, demo score label and an invitation to start a plan. Never a personalised plan.
      </button>
      <h2>Deliverable 7 examples</h2>
      {SCENARIOS.filter((s) => !s.id.startsWith('LEE')).map((s) => (
        <button key={s.id} type="button" className="card entry" onClick={() => dispatch({ type: 'loadScenario', id: s.id })}>
          <strong>{s.title}</strong>
          {s.summary}
          {s.assumptions && <span className="muted" style={{ display: 'block' }}>Fixture assumption: {s.assumptions}</span>}
        </button>
      ))}
      <h2>Workbook validation cases</h2>
      {Object.keys(CASE_FIXTURES).map((id) => {
        const wb = CONFIG.validation_cases.find((c) => c.Case === id)!;
        return (
          <button key={id} type="button" className="card entry" onClick={() => dispatch({ type: 'loadCase', id })}>
            <strong>{id}</strong>
            {wb.Inputs}
            <span className="muted" style={{ display: 'block' }}>Expected: {wb['Pass condition']}</span>
          </button>
        );
      })}
      <button type="button" onClick={() => dispatch({ type: 'navigate', route: { name: 'tests' } })}>Run automated checks</button>
    </main>
  );
}

export function Tests() {
  const h = useRef<HTMLHeadingElement>(null);
  useEffect(() => { h.current?.focus(); }, []);
  const results = useMemo(runAllCases, []);
  const passed = results.filter((r) => r.pass).length;
  return (
    <main>
      <h1 tabIndex={-1} ref={h}>Automated checks</h1>
      <p role="status"><strong>{passed} of {results.length} cases pass.</strong> Engine-level checks; the same suite runs with <code>npm test</code>.</p>
      {results.map((r) => (
        <details className="card" key={r.id}>
          <summary>
            <span className={`badge ${r.pass ? 'ok' : 'danger'}`}>{r.pass ? 'Pass' : 'Fail'}</span> <strong>{r.id}</strong> {r.title}
          </summary>
          <ul>{r.checks.map((c) => <li key={c.label}>{c.ok ? '✓' : '✗'} {c.label}</li>)}</ul>
        </details>
      ))}
    </main>
  );
}
