import { useId, useState } from 'react';
import { FIELDS, OTHER_MAX, helperText, isOtherOption, isRequired, optionLabel, questionLabel } from '../config/fields';
import { makeOptionAnswer, makeTextAnswer, optionIds, toggleMulti } from '../engine/answers';
import type { Answer, Answers } from '../engine/types';
import { announce } from './live';
import { MobilityIcon } from './MobilityIcon';

// Layout per field (storyboard): grids for short single choices, chips for long multi lists,
// segmented rows for Yes / No / Not sure.
const LAYOUT: Record<string, string> = {
  Q03: 'cols-2', Q04: 'cols-2', Q11: 'cols-2 tiles', Q12: 'chips', Q14: 'chips', Q13: 'seg', Q16: 'seg',
};

interface Props {
  fieldId: string;
  answers: Answers;
  stash: Answers;
  self: boolean;
  error?: string | null;
  showIds: boolean;
  onChange: (fieldId: string, answer: Answer | null) => void;
  onRestore: (fieldId: string) => void;
  onDiscardStash: (fieldId: string) => void;
}

function describeAnswer(a: Answer): string {
  if (a.text !== undefined) return `“${a.text}”`;
  return (a.option_ids ?? []).map(optionLabel).join(', ');
}

export function Field(p: Props) {
  const f = FIELDS[p.fieldId];
  const id = useId();
  const label = questionLabel(p.fieldId, p.self);
  const hint = helperText(p.fieldId);
  const required = isRequired(p.fieldId);
  const stashed = p.stash[p.fieldId];
  const current = p.answers[p.fieldId];
  const errId = `${id}-err`;
  const hintId = `${id}-hint`;
  const describedBy = [hint ? hintId : null, p.error ? errId : null].filter(Boolean).join(' ') || undefined;

  const restore = stashed && !current && (
    <div className="banner warn" role="note">
      <p>You answered this before: <strong>{describeAnswer(stashed)}</strong>. Please confirm it still applies.</p>
      <div className="row">
        <button type="button" className="small" onClick={() => p.onRestore(p.fieldId)}>Use previous answer</button>
        <button type="button" className="small" onClick={() => p.onDiscardStash(p.fieldId)}>Answer again</button>
      </div>
    </div>
  );

  const legend = (
    <legend id={`${id}-legend`}>
      {label}
      {!required && <span className="muted"> (optional)</span>}
      {p.showIds && <span className="qid">{p.fieldId}</span>}
    </legend>
  );

  if (f.control === 'text') {
    const max = f.max_length ?? 60;
    const value = current?.text ?? '';
    return (
      <fieldset className={p.error ? 'has-error' : ''} data-field={p.fieldId}>
        {legend}
        {restore}
        {hint && <p className="hint" id={hintId}>{hint}</p>}
        {p.fieldId === 'Q26' ? (
          <textarea
            aria-labelledby={`${id}-legend`} aria-describedby={describedBy} maxLength={max} value={value}
            onChange={(e) => p.onChange(p.fieldId, makeTextAnswer(p.fieldId, e.target.value, max))}
          />
        ) : (
          <input
            type="text" aria-labelledby={`${id}-legend`} aria-describedby={describedBy} maxLength={max} value={value}
            autoComplete="off"
            onChange={(e) => p.onChange(p.fieldId, makeTextAnswer(p.fieldId, e.target.value, max))}
          />
        )}
        {p.fieldId === 'Q26' && <p className="counter" aria-live="polite">{value.length} / {max}</p>}
      </fieldset>
    );
  }

  const options = p.fieldId === 'Q19'
    ? [...optionIds(p.answers, 'Q07').map((o) => ({ id: o, label_en: optionLabel(o) })), { id: 'Q19_UNKNOWN', label_en: 'Not sure' }]
    : f.options;
  const sel = optionIds(p.answers, p.fieldId);
  const multi = f.control === 'multi';
  const otherSelected = sel.find(isOtherOption);

  const pick = (optId: string) => {
    if (multi) {
      const { next, cleared } = toggleMulti(sel, p.fieldId, optId);
      if (cleared.length) announce(`${optionLabel(optId)} selected. Other selections were cleared.`);
      const keepOther = next.some(isOtherOption) ? current?.other_text ?? null : null;
      p.onChange(p.fieldId, makeOptionAnswer(p.fieldId, next, keepOther));
    } else {
      p.onChange(p.fieldId, makeOptionAnswer(p.fieldId, [optId], isOtherOption(optId) ? current?.other_text ?? null : null));
    }
  };

  return (
    <fieldset className={p.error ? 'has-error' : ''} data-field={p.fieldId} aria-describedby={describedBy}>
      {legend}
      {restore}
      {hint && <p className="hint" id={hintId}>{hint}</p>}
      {p.error && <p className="error" id={errId}>{p.error}</p>}
      {p.fieldId === 'Q04'
        ? <DistrictList options={options} selected={sel} name={id} onPick={pick} />
        : (
          <div className={`options ${LAYOUT[p.fieldId] ?? ''}`}>
            {options.map((o) => (
              <Option key={o.id} id={o.id} label={o.label_en} name={id} multi={multi} checked={sel.includes(o.id)} onPick={pick} showIds={p.showIds}
                icon={p.fieldId === 'Q11' ? <MobilityIcon id={o.id} /> : undefined} />
            ))}
          </div>
        )}
      {otherSelected && (
        <div style={{ marginTop: '0.5rem' }}>
          <label htmlFor={`${id}-other`} className="hint">Please describe (optional, avoid names or ID numbers)</label>
          <input
            id={`${id}-other`} type="text" maxLength={OTHER_MAX} value={current?.other_text ?? ''}
            onChange={(e) => p.onChange(p.fieldId, makeOptionAnswer(p.fieldId, sel, e.target.value.slice(0, OTHER_MAX) || null))}
          />
        </div>
      )}
    </fieldset>
  );
}

function Option(p: { id: string; label: string; name: string; multi: boolean; checked: boolean; onPick: (id: string) => void; showIds?: boolean; icon?: JSX.Element }) {
  return (
    <label className={`opt ${p.multi ? 'check' : 'radio'}${p.checked ? ' selected' : ''}`}>
      <input type={p.multi ? 'checkbox' : 'radio'} name={p.name} checked={p.checked} onChange={() => p.onPick(p.id)} />
      <span className="ind" aria-hidden="true">{p.checked ? '✓' : ''}</span>
      {p.icon && <span className="tile-icon">{p.icon}</span>}
      <span className="lbl">{p.label}{p.showIds && <span className="qid">{p.id}</span>}</span>
    </label>
  );
}

/** Searchable district list (D5 §5: search is appropriate for 18 districts). */
function DistrictList(p: { options: { id: string; label_en: string }[]; selected: string[]; name: string; onPick: (id: string) => void }) {
  const [q, setQ] = useState('');
  const pinned = ['Q04_O19', 'Q04_O20'];
  const filtered = p.options.filter((o) => pinned.includes(o.id) || p.selected.includes(o.id) || o.label_en.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <label className="hint" htmlFor={`${p.name}-search`}>Search districts</label>
      <input id={`${p.name}-search`} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. Sha Tin" autoComplete="off" />
      <p className="sr-only" aria-live="polite">{filtered.length} options shown</p>
      <div className="options cols-2" style={{ marginTop: '0.5rem' }}>
        {filtered.map((o) => (
          <Option key={o.id} id={o.id} label={o.label_en} name={p.name} multi={false} checked={p.selected.includes(o.id)} onPick={p.onPick} />
        ))}
      </div>
    </>
  );
}
