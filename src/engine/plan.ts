// Deterministic demo plan assembly following the D7 nine-section shell and the D9 §6
// result envelope. Draft rules R01–R30 stay disabled: they are never evaluated to
// choose content. Rule IDs appear only as traceability metadata copied from D7 §3.
import { CONFIG, optionLabel } from '../config/fields';
import { anySelected, isResolved, optionIds, selected } from './answers';
import { evaluateGates } from './gates';
import { isSelf, isVisible } from './visibility';
import { hasFinding } from './scan';
import { buildPayload, payloadHash } from './payload';
import {
  FOOTER, MODULE_HEADINGS, MODULE_TRACE, SUSPECTED_NOTICE, UNAVAILABLE,
} from './content';
import type { Answer, Answers, DiagnosisStatus, PlanStatus, Scan } from './types';

if (CONFIG.production_enabled || CONFIG.rules.some((r) => r.enabled)) {
  // The prototype must never run against a configuration marked as approved for real use.
  throw new Error('Prototype refuses to run: draft config has production/enabled rules set.');
}

export interface PlanModule {
  goal_id: string;
  heading: string;
  available: boolean;
  why: string | null;
  steps: string[];
  notes: string[];
  rule_ids: string[];
  template_ids: string[];
  evidence_field_ids: string[];
  /** Guidance cards (D7 §4 pattern). Used where the storyboard shows several cards per module. */
  cards: { title: string; why: string; steps: string[]; fromScan: boolean }[];
  /** Offer "Add a home scan" when room-level findings could add context (pathway A). */
  scanPrompt: boolean;
}

export interface CardSection { message: string; checks: string[]; notes: string[] }
export interface DemoListing { name: string; provider: string; why: string; check: string }

export interface Plan {
  status: PlanStatus;
  plan_id: string | null;
  diagnosis_status: DiagnosisStatus;
  scope: 'dementia_pilot';
  scan_included: boolean;
  scan: Scan | null;
  name: string;
  generated_at: string;
  input_hash: string;
  facts: string[];
  goalsSummary: string[];
  safety: string[];
  modules: PlanModule[];
  services: (CardSection & { listing: DemoListing | null }) | null;
  products: (CardSection & { missingFacts: string[] }) | null;
  additional: { text: string; rule_ids: string[]; evidence_field_ids: string[] }[];
  missing: { field_id: string; impact: string }[];
  limitations: string[];
  nextSteps: string[];
  footer: string;
  payload: Answer[];
  versions: { rules: string; content: string; config: string };
  service_ids: string[];
  product_ids: string[];
}

const labels = (a: Answers, f: string, exclude: string[] = []) =>
  optionIds(a, f).filter((o) => !exclude.includes(o)).map((o) => optionLabel(o).toLowerCase());

const join = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join('; ')}; ${xs[xs.length - 1]}`);

const RELATION_NAME: Record<string, string> = {
  Q01_O01: 'you', Q01_O02: 'your parent', Q01_O03: 'your partner', Q01_O04: 'your relative',
  Q01_O05: 'the person you care for', Q01_O06: 'the person you care for',
};

export function displayName(a: Answers): string {
  const nick = a.Q02?.text?.trim();
  if (nick) return nick;
  return RELATION_NAME[optionIds(a, 'Q01')[0]] ?? 'your loved one';
}

const LIVING: Record<string, string> = {
  Q09_O01: 'lives alone at home', Q09_O02: 'lives with family or others', Q09_O03: 'lives with a paid helper',
  Q09_O04: 'lives in a residential care home', Q09_O05: 'is in hospital or temporary care',
  Q09_O06: 'has another living arrangement', Q09_O07: 'living arrangement not known',
};

const ACCOMPANYING = ['Q08_O03', 'Q08_O04', 'Q08_O05', 'Q08_O06', 'Q08_O07', 'Q08_O08', 'Q08_O09', 'Q08_O10'];
const CONCRETE_GOALS = ['Q07_O01', 'Q07_O02', 'Q07_O03', 'Q07_O04', 'Q07_O05', 'Q07_O06', 'Q07_O07', 'Q07_O08', 'Q07_O10'];

const accompanying = (a: Answers) =>
  optionIds(a, 'Q08').filter((o) => ACCOMPANYING.includes(o)).map((o) => optionLabel(o).toLowerCase());

function districtPhrase(a: Answers): string | null {
  const d = optionIds(a, 'Q04')[0];
  if (!d || d === 'Q04_O20') return null;
  if (d === 'Q04_O19') return 'outside Hong Kong';
  return `in ${optionLabel(d)}`;
}

function buildFacts(a: Answers, name: string, self: boolean, scan: Scan | null): string[] {
  const facts: string[] = [];
  const subj = self ? 'You' : name.charAt(0).toUpperCase() + name.slice(1);
  const living = optionIds(a, 'Q09')[0];
  const dist = districtPhrase(a);
  if (living) {
    let phrase = LIVING[living];
    if (self) phrase = phrase.replace(/^lives/, 'live').replace(/^is /, 'are ').replace(/^has /, 'have ');
    facts.push(`${subj} ${phrase}${dist ? ` ${dist}` : ''}.`);
  } else if (dist) facts.push(`Location: ${dist}.`);
  if (selected(a, 'Q08', 'Q08_O01')) facts.push('You reported a dementia diagnosis by a healthcare professional.');
  if (selected(a, 'Q08', 'Q08_O02')) facts.push('You reported memory or thinking changes without a confirmed dementia diagnosis.');
  const acc = accompanying(a);
  if (acc.length) facts.push(`Other reported conditions: ${join(acc)}.`);
  const support = labels(a, 'Q10', ['Q10_O09']);
  if (support.length) facts.push(`Current support: ${join(support)}.`);
  const mob = optionIds(a, 'Q11')[0];
  if (mob && mob !== 'Q11_O08') facts.push(`Moving around: ${optionLabel(mob).toLowerCase()}.`);
  const adl = labels(a, 'Q12', ['Q12_O08', 'Q12_O09']);
  if (adl.length) facts.push(`Help needed with: ${join(adl)}.`);
  if (selected(a, 'Q13', 'Q13_O01')) facts.push('A fall in the past 12 months was reported.');
  const changes = labels(a, 'Q15', ['Q15_O09', 'Q15_O10']);
  if (changes.length) facts.push(`Changes noticed: ${join(changes)}.`);
  const q17 = optionIds(a, 'Q17')[0];
  if (q17 && isVisible('Q17', a)) facts.push(`Assessment so far: ${optionLabel(q17).toLowerCase()}.`);
  const barriers = labels(a, 'Q18', ['Q18_O05', 'Q18_O06']);
  if (barriers.length && isVisible('Q18', a)) facts.push(`Assessment difficulties: ${join(barriers)}.`);
  if (isVisible('Q22', a) && isResolved(a, 'Q22') && a.Q22.state === 'answered')
    facts.push(`Caregiving feels: ${labels(a, 'Q22').join('')}.`);
  if (isVisible('Q23', a)) {
    const fam = labels(a, 'Q23', ['Q23_O07']);
    if (fam.length) facts.push(`Family situation: ${join(fam)}.`);
  }
  if (isVisible('Q24', a)) {
    const prefs = labels(a, 'Q24', ['Q24_O10']);
    if (prefs.length) facts.push(`Preferences to respect: ${join(prefs)}.`);
  }
  if (scan) {
    facts.push(
      `A fictional ${scan.room.toLowerCase()} scan from ${scan.captured_at} was included: ${scan.findings[0].charAt(0).toLowerCase() + scan.findings[0].slice(1)}. Scan evidence is preliminary.`,
    );
  }
  return facts;
}

function orderedGoals(a: Answers): string[] {
  const goals = optionIds(a, 'Q07');
  const first = isVisible('Q19', a) ? optionIds(a, 'Q19')[0] : undefined;
  if (first && goals.includes(first)) return [first, ...goals.filter((g) => g !== first)];
  return goals;
}

function buildModule(goal: string, a: Answers, name: string, self: boolean, scan: Scan | null, concrete: boolean): PlanModule | null {
  const their = self ? 'your' : 'their';
  const base: PlanModule = {
    goal_id: goal, heading: MODULE_HEADINGS[goal], available: false, why: null, steps: [], notes: [],
    rule_ids: MODULE_TRACE[goal].rules, template_ids: MODULE_TRACE[goal].templates, evidence_field_ids: ['Q07'],
    cards: [], scanPrompt: false,
  };
  const suspected = selected(a, 'Q08', 'Q08_O02');
  switch (goal) {
    case 'Q07_O02': {
      const steps = ['Note examples of observed changes and when they occur, to discuss with a healthcare professional.'];
      const notes: string[] = [];
      if (selected(a, 'Q18', 'Q18_O01') && isVisible('Q18', a)) {
        steps.push('Ask about concerns respectfully and explore assessment options together; do not pressure or assume consent.');
        steps.push('Ask a qualified professional whether an informant-based questionnaire such as IQCODE would be appropriate. The app does not administer or score it.');
      } else {
        steps.push(self ? 'Discuss assessment options with a healthcare professional.' : `Discuss assessment options with ${name} and a healthcare professional.`);
      }
      if (isVisible('Q18', a) && anySelected(a, 'Q18', ['Q18_O02', 'Q18_O03', 'Q18_O04'])) {
        notes.push('Demo content about waiting time, travel or cost barriers is unavailable in this prototype.');
      }
      return {
        ...base, available: true, steps, notes,
        why: suspected
          ? 'You reported memory or thinking changes without a confirmed diagnosis and asked about assessment.'
          : 'You asked about assessment or professional advice.',
        evidence_field_ids: ['Q07', 'Q08', 'Q17', 'Q18'].filter((f) => isVisible(f, a)),
      };
    }
    case 'Q07_O03': {
      const notes = suspected
        ? ['Some dementia services require a confirmed diagnosis. Eligibility for those services cannot be assumed.']
        : [];
      return {
        ...base, available: true, notes,
        why: 'You asked about care services or respite.',
        steps: [
          'Explore community dementia support and ask about the types of help available for everyday care.',
          `Check whether a service can accommodate ${their} preferences and current abilities, and what assessment or application is needed.`,
        ],
        evidence_field_ids: ['Q07', 'Q08', 'Q09', 'Q10'],
      };
    }
    case 'Q07_O04': {
      const needs = [
        selected(a, 'Q12', 'Q12_O01') ? 'bathing' : null,
        selected(a, 'Q12', 'Q12_O04') ? 'transfer' : null,
      ].filter(Boolean);
      const needPhrase = needs.length ? needs.join(' and ') : 'daily activity and mobility';
      const notes = scan
        ? [`Scan observation (preliminary): ${scan.findings[0]}. Image-based findings can be incomplete and do not show that a room is safe.`]
        : [];
      return {
        ...base, available: true, notes, scanPrompt: !scan,
        why: 'You asked about suitable equipment or products.',
        steps: [
          `Discuss ${needPhrase} needs with an occupational therapist or suitable professional before choosing equipment.`,
          `Check the available space and whether the proposed aid matches ${their} abilities and preferences.`,
        ],
        evidence_field_ids: ['Q07', 'Q11', 'Q12', ...(scan ? ['SCAN'] : [])],
      };
    }
    case 'Q07_O06': {
      const fam = isVisible('Q23', a) ? labels(a, 'Q23', ['Q23_O07']) : [];
      return {
        ...base, available: true,
        why: fam.length ? `You reported: ${join(fam)}.` : 'You asked for help communicating or coordinating with family.',
        steps: [
          self
            ? 'Think about what support you would feel comfortable considering, and share this with family.'
            : `Ask ${name} what support they would feel comfortable considering.`,
          'Arrange a discussion about responsibilities and preferences without assuming one family member speaks for everyone.',
          'Agree a small next step together; seek professional mediation or advice if disagreements cannot be resolved safely.',
        ],
        evidence_field_ids: ['Q07', 'Q23'].filter((f) => f === 'Q07' || isVisible(f, a)),
      };
    }
    case 'Q07_O08': {
      const feel = isVisible('Q22', a) && a.Q22?.state === 'answered' ? labels(a, 'Q22').join('') : null;
      return {
        ...base, available: true,
        why: feel ? `You said caregiving feels ${feel}.` : 'You asked for support with your own wellbeing as a caregiver.',
        steps: [
          'Consider which responsibilities could be shared or supported by respite services.',
          'Discuss options with a caregiver support professional if managing care feels overwhelming.',
        ],
        evidence_field_ids: ['Q07', 'Q22'].filter((f) => f === 'Q07' || isVisible(f, a)),
      };
    }
    case 'Q07_O05': {
      // Storyboard D3 demonstration content. Shown only when the specific evidence exists;
      // otherwise the goal is marked unavailable. Pronouns are neutral (never inferred from a name).
      const Subj = self ? 'You' : name.charAt(0).toUpperCase() + name.slice(1);
      const aid = selected(a, 'Q11', 'Q11_O02');
      const traits = [
        aid ? (self ? 'use a walking aid' : 'uses a walking aid') : null,
        selected(a, 'Q12', 'Q12_O01') ? (self ? 'need help with bathing' : 'needs help with bathing') : null,
        selected(a, 'Q13', 'Q13_O01') ? (self ? 'have fallen in the past year' : 'has fallen in the past year') : null,
      ].filter(Boolean) as string[];
      const bathingRisk = selected(a, 'Q12', 'Q12_O01') && (aid || selected(a, 'Q13', 'Q13_O01'));
      const traitText = `${Subj} ${traits.length > 1 ? `${traits.slice(0, -1).join(', ')} and ${traits[traits.length - 1]}` : traits[0]}.`;
      const cards: PlanModule['cards'] = [];
      const showerScan = hasFinding(scan, 'shower');
      if (bathingRisk && showerScan) {
        cards.push({
          title: 'Make the route to the shower safer',
          why: `${traitText} The scan noted a possible obstacle near the shower entrance.`,
          steps: [
            `Keep the shower entrance clear${aid ? ` and check it is wide enough for ${their} walking aid` : ''}.`,
            'Discuss bathing and transfer needs with an occupational therapist before changing equipment.',
            ...(hasFinding(scan, 'wet floor') ? ['Ask about non-slip surfaces, as the scan also noted a wet floor area.'] : []),
          ],
          fromScan: true,
        });
      } else if (bathingRisk) {
        cards.push({
          title: 'Reduce fall risk during bathing',
          why: traitText,
          steps: ['Discuss bathing and transfer needs with an occupational therapist.'],
          fromScan: false,
        });
      }
      if (selected(a, 'Q15', 'Q15_O03')) {
        cards.push({
          title: 'Agree a routine for appliance checks',
          why: self ? 'You noticed you sometimes forget appliances.' : `You noticed ${name} sometimes forgets appliances.`,
          steps: ['A shared checklist can help, without monitoring devices.'],
          fromScan: false,
        });
      }
      const notes = selected(a, 'Q15', 'Q15_O02')
        ? ['Demo content about getting lost or leaving home unexpectedly is unavailable in this prototype.']
        : [];
      if (!cards.length) return { ...base, notes: [UNAVAILABLE, ...notes] };
      return {
        ...base, available: true, cards, notes,
        steps: cards.map((c) => c.steps[0]),
        scanPrompt: !scan,
        why: 'You asked for help managing daily care and safety.',
        evidence_field_ids: ['Q07', 'Q11', 'Q12', 'Q13', 'Q15', ...(scan ? ['SCAN'] : [])],
      };
    }
    case 'Q07_O07':
      return {
        ...base, notes: [UNAVAILABLE, 'This plan does not confirm eligibility for any subsidy, voucher or financial support.'],
        evidence_field_ids: ['Q07', 'Q21', 'Q25'].filter((f) => f === 'Q07' || isVisible(f, a)),
      };
    case 'Q07_O09':
      // D9 proposed default: show overview only when no concrete goal is selected.
      if (concrete) return null;
      return { ...base, notes: [UNAVAILABLE] };
    case 'Q07_O10': {
      const other = a.Q07?.other_text?.trim();
      return {
        ...base,
        why: other ? `You described: “${other}”` : 'You selected Other.',
        notes: [UNAVAILABLE, 'Only reviewed Agewhale content can be matched to a specific concern; nothing external is suggested.'],
      };
    }
    default:
      return { ...base, notes: [UNAVAILABLE] };
  }
}

export interface PlanInput {
  answers: Answers;
  scan: Scan | null;
  now?: string;
}

/** Returns a plan envelope. For non-plan states, plan_id is null and no modules are built. */
export function buildPlan({ answers: a, scan, now }: PlanInput): Plan {
  const gates = evaluateGates(a);
  const generated_at = now ?? new Date().toISOString().slice(0, 10);
  const name = displayName(a);
  const self = isSelf(a);
  const input_hash = payloadHash(a, scan?.scan_id ?? null);
  const empty: Plan = {
    status: 'clarification_required', plan_id: null, diagnosis_status: gates.diagnosis_status, scope: 'dementia_pilot',
    scan_included: false, scan: null, name, generated_at, input_hash, facts: [], goalsSummary: [], safety: [],
    modules: [], services: null, products: null, additional: [], missing: [], limitations: [], nextSteps: [],
    footer: FOOTER, payload: buildPayload(a),
    versions: { rules: 'draft-disabled', content: 'D7-fixture-0.1', config: CONFIG.version },
    service_ids: [], product_ids: [],
  };
  if (gates.permission !== 'ok') return { ...empty, status: 'permission_blocked', payload: [] };
  if (gates.safety.length) return { ...empty, status: 'safety_interruption' };
  if (gates.contradictions.length) return { ...empty, status: 'clarification_required' };
  if (gates.scope !== 'dementia') return { ...empty, status: 'out_of_scope' };
  if (gates.missing.length) return { ...empty, status: 'clarification_required' };

  const goals = orderedGoals(a);
  const concrete = goals.some((g) => CONCRETE_GOALS.includes(g));
  const modules = goals.map((g) => buildModule(g, a, name, self, scan, concrete)).filter(Boolean) as PlanModule[];

  const safety: string[] = [];
  if (gates.diagnosis_status === 'reported_unconfirmed') safety.push(SUSPECTED_NOTICE);

  const limitations: string[] = [];
  const acc = accompanying(a);
  if (acc.length) {
    limitations.push(
      `Accompanying conditions (${join(acc)}) are considered only as context for daily functioning. This plan does not provide treatment, rehabilitation or medical advice for them.`,
    );
  }
  if (goals.includes('Q07_O09') && concrete) {
    limitations.push('“Not sure where to start” was also selected. The guidance starts with your first priority instead of a general overview.');
  }

  // Section 5: services only when requested (Q07_O03). No verified records exist in the prototype.
  const services: Plan['services'] = goals.includes('Q07_O03')
    ? {
        message:
          'No verified service matches are available yet. Candidate database records must have coverage, eligibility and current availability reviewed before real services can be shown.',
        checks: ['Eligibility and any assessment or referral needed', 'Current availability and waiting time', 'Fees', 'Transport and location', 'Language'],
        // Storyboard D4: one clearly fictional listing to show the card pattern. Never a real
        // provider; shown only when a Hong Kong district is known (no local match otherwise).
        listing: districtPhrase(a)?.startsWith('in ')
          ? {
              name: 'Community dementia support service',
              provider: `Demo provider · ${optionLabel(optionIds(a, 'Q04')[0])}`,
              why: `you asked for care services${selected(a, 'Q09', 'Q09_O02') ? ` and ${self ? 'you live' : `${name} lives`} at home with family` : ''}.`,
              check: 'eligibility, current availability, fees.',
            }
          : null,
        notes: [
          ...(gates.diagnosis_status === 'reported_unconfirmed' ? ['Services that require a confirmed diagnosis are not suggested as eligible.'] : []),
          ...(!districtPhrase(a) ? ['District not supplied, so local services cannot be matched.'] : []),
          ...(selected(a, 'Q04', 'Q04_O19') ? ['The person lives outside Hong Kong, so Hong Kong services may not apply.'] : []),
        ],
      }
    : null;

  // Section 6: products only when requested (Q07_O04). Fit facts are never collected by the form.
  const products: Plan['products'] = goals.includes('Q07_O04')
    ? {
        message: 'Specific products withheld for now. We need a few details to suggest a safe fit:',
        missingFacts: [
          ...(selected(a, 'Q12', 'Q12_O01') || scan?.room === 'Bathroom' ? ['Bathroom measurements'] : ['Measurements of the space where equipment would be used']),
          'Transfer needs and fitting advice',
        ],
        checks: ['Relevant measurements and available space', 'Load limits', 'Professional fitting advice', `${self ? 'Your' : 'The person’s'} preferences`],
        notes: isVisible('Q24', a) && selected(a, 'Q24', 'Q24_O04')
          ? ['Monitoring devices are excluded because you indicated monitoring devices are not wanted.']
          : [],
      }
    : null;

  // Section 7: outside-goal considerations. Separate, optional, never product cards.
  const additional: Plan['additional'] = [];
  const dailySafety = goals.includes('Q07_O05');
  if (!dailySafety && selected(a, 'Q15', 'Q15_O02')) {
    additional.push({
      text: `Getting lost or leaving home unexpectedly was reported. You can add “Managing daily care and safety” to your goals to explore this.${
        isVisible('Q24', a) && selected(a, 'Q24', 'Q24_O04') ? ' Your preference not to use monitoring devices will be respected.' : ''
      }`,
      rule_ids: ['R11'], evidence_field_ids: ['Q15'],
    });
  }
  if (!dailySafety && !goals.includes('Q07_O04') && selected(a, 'Q13', 'Q13_O01')) {
    additional.push({ text: 'A fall in the past 12 months was reported. Consider discussing falls with a healthcare professional.', rule_ids: ['R12'], evidence_field_ids: ['Q13'] });
  }
  if (!dailySafety && (selected(a, 'Q12', 'Q12_O06') || selected(a, 'Q15', 'Q15_O08'))) {
    additional.push({
      text: 'Difficulty managing medication was reported. A pharmacist or clinician can review medication support. This app does not give medication advice.',
      rule_ids: ['R13'], evidence_field_ids: ['Q12', 'Q15'],
    });
  }
  if (!dailySafety && selected(a, 'Q15', 'Q15_O03') && selected(a, 'Q09', 'Q09_O01')) {
    additional.push({
      text: 'Forgetting appliances or other safety tasks while living alone was reported. You can add “Managing daily care and safety” to your goals to explore this.',
      rule_ids: ['R10'], evidence_field_ids: ['Q15', 'Q09'],
    });
  }

  // Section 8: material missing or uncertain information only (not every skipped field).
  const missing: Plan['missing'] = [];
  if (selected(a, 'Q04', 'Q04_O20')) missing.push({ field_id: 'Q04', impact: 'District not supplied; local availability cannot be matched reliably.' });
  if (selected(a, 'Q03', 'Q03_O08') && (goals.includes('Q07_O03') || goals.includes('Q07_O07')))
    missing.push({ field_id: 'Q03', impact: 'Age group not known; age-based eligibility cannot be checked.' });
  if (isVisible('Q17', a) && selected(a, 'Q17', 'Q17_O05'))
    missing.push({ field_id: 'Q17', impact: 'Assessment status not known; the assessment pathway is not fully established.' });
  if (isVisible('Q17', a) && selected(a, 'Q08', 'Q08_O01') && selected(a, 'Q17', 'Q17_O02'))
    missing.push({ field_id: 'Q17', impact: '“Waiting for appointment” alongside a reported diagnosis may mean a follow-up appointment. Please check this answer.' });
  if (goals.includes('Q07_O04'))
    missing.push({ field_id: 'FIT_NOT_COLLECTED', impact: 'Measurements, transfer needs and professional fitting advice are not collected, so specific products cannot be assessed.' });
  if ((goals.includes('Q07_O07') || goals.includes('Q07_O03')) && (!isResolved(a, 'Q25') || a.Q25.state !== 'answered'))
    missing.push({ field_id: 'Q25', impact: 'Government care service application status is not known; eligibility is not confirmed.' });
  if (goals.includes('Q07_O07') && (!isResolved(a, 'Q21') || a.Q21.state !== 'answered'))
    missing.push({ field_id: 'Q21', impact: 'Cost or funding preference not provided.' });

  const unavailable = modules.filter((m) => !m.available);
  if (unavailable.length) limitations.push(`Demo content unavailable for: ${unavailable.map((m) => m.heading).join('; ')}.`);

  const nextSteps: string[] = [];
  for (const m of modules) if (m.available && m.steps[0] && !nextSteps.includes(m.steps[0])) nextSteps.push(m.steps[0]);
  if (gates.diagnosis_status === 'reported_unconfirmed' && !goals.includes('Q07_O02'))
    nextSteps.push('Discuss the changes you have noticed with a qualified healthcare professional.');
  nextSteps.push('Request a consultation if you would like to talk this through (demo placeholder; no request is sent).');
  nextSteps.push('Review and correct your information at any time.');

  const status: PlanStatus = missing.length || unavailable.length ? 'partial' : 'complete_for_request';
  const goalsSummary = goals.map((g) => optionLabel(g));

  return {
    ...empty,
    status,
    plan_id: `plan_demo_${input_hash}`,
    scan_included: !!scan,
    scan,
    facts: buildFacts(a, name, self, scan),
    goalsSummary,
    safety,
    modules,
    services,
    products,
    additional,
    missing,
    limitations,
    nextSteps,
  };
}

/** D7 §4 partial notice, built from the specific missing facts. */
export function partialNotice(p: Plan): string | null {
  if (p.status !== 'partial') return null;
  const reasons = [
    ...p.missing.map((m) => m.impact.split(';')[0].replace(/\.$/, '').toLowerCase()),
    ...(p.modules.some((m) => !m.available) ? ['demo content is unavailable for some goals'] : []),
  ];
  return `Some recommendations are limited because ${join(reasons)}. You can still review the guidance below and update your information when you are ready.`;
}
