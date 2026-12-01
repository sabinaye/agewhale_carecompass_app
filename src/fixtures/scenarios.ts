// Fictional fixtures only. A–D follow Deliverable 7 §5; C01–C11 follow Batch 1 sheet 08.
// Where D7/C-cases leave a field unspecified, a plausible fictional value is chosen and
// noted in `assumptions`.
import { makeOptionAnswer, makeTextAnswer } from '../engine/answers';
import type { Answers } from '../engine/types';

type Spec = Record<string, string[] | string | { ids: string[]; other: string }>;

export function answersFrom(spec: Spec): Answers {
  const a: Answers = {};
  for (const [f, v] of Object.entries(spec)) {
    const ans = typeof v === 'string'
      ? makeTextAnswer(f, v, 500)
      : Array.isArray(v) ? makeOptionAnswer(f, v) : makeOptionAnswer(f, v.ids, v.other);
    if (ans) a[f] = ans;
  }
  return a;
}

export interface Scenario {
  id: string;
  title: string;
  summary: string;
  spec: Spec;
  scanRoom?: 'Bathroom';
  assumptions?: string;
}

const FICTIONAL = { Q05: ['Q05_O03'] };

// Handoff demo case: Mrs Lee (D7 Example C, extended per the journey storyboard).
const MRS_LEE: Spec = {
  ...FICTIONAL, Q01: ['Q01_O02'], Q02: 'Mrs Lee', Q03: ['Q03_O06'], Q04: ['Q04_O06'],
  Q06: ['Q06_O02'], Q07: ['Q07_O03', 'Q07_O04', 'Q07_O05'], Q08: ['Q08_O01', 'Q08_O03'], Q09: ['Q09_O02'], Q10: ['Q10_O01'],
  Q11: ['Q11_O02'], Q12: ['Q12_O01', 'Q12_O04'], Q13: ['Q13_O01'], Q14: ['Q14_O03'],
  Q15: ['Q15_O01', 'Q15_O03', 'Q15_O06'], Q16: ['Q16_O02'], Q19: ['Q07_O05'], Q20: ['Q20_O04'],
};
const LEE_NOTE = 'Q06, Q10, Q14 and Q15 "repeated questions" taken from the storyboard or chosen for demo; Q24/Q25 left skipped.';

export const SCENARIOS: Scenario[] = [
  {
    id: 'LEE-C', title: 'Mrs Lee · basic information + home scan (pathway C)',
    summary: 'Storyboard journey. Dementia + stroke, walking aid, bathing and transfers, fall this year; bathroom scan included.',
    spec: MRS_LEE, scanRoom: 'Bathroom', assumptions: LEE_NOTE,
  },
  {
    id: 'LEE-A', title: 'Mrs Lee · basic information only (pathway A)',
    summary: 'Same answers, no scan. Compare the daily care guidance with pathway C.',
    spec: MRS_LEE, assumptions: LEE_NOTE,
  },
  {
    id: 'A', title: 'Example A · Mrs Chan',
    summary: 'Confirmed dementia; care services and caregiver wellbeing; no scan.',
    spec: {
      ...FICTIONAL, Q01: ['Q01_O02'], Q02: 'Mrs Chan', Q03: ['Q03_O06'], Q04: ['Q04_O14'],
      Q06: ['Q06_O02', 'Q06_O05'], Q07: ['Q07_O03', 'Q07_O08'], Q08: ['Q08_O01'], Q09: ['Q09_O02'], Q10: ['Q10_O01'],
      Q11: ['Q11_O01'], Q12: ['Q12_O01', 'Q12_O05'], Q13: ['Q13_O02'], Q14: ['Q14_O03'],
      Q15: ['Q15_O01', 'Q15_O06'], Q16: ['Q16_O02'], Q19: ['Q07_O03'], Q20: ['Q20_O02'], Q22: ['Q22_O03'],
      Q24: ['Q24_O01'], Q25: ['Q25_O01'],
    },
    assumptions: 'D7 "difficulty managing daily routines" mapped to Q12 bathing/dressing and meals/shopping; age, Q15, Q24, Q25 chosen for demo.',
  },
  {
    id: 'B', title: 'Example B · Mr Wong',
    summary: 'Unconfirmed memory changes; assessment advice; person declines assessment; district not supplied.',
    spec: {
      ...FICTIONAL, Q01: ['Q01_O02'], Q02: 'Mr Wong', Q03: ['Q03_O05'], Q04: ['Q04_O20'],
      Q06: ['Q06_O03'], Q07: ['Q07_O02'], Q08: ['Q08_O02'], Q09: ['Q09_O02'], Q10: ['Q10_O01'],
      Q11: ['Q11_O01'], Q12: ['Q12_O08'], Q13: ['Q13_O02'], Q14: ['Q14_O03'],
      Q15: ['Q15_O01'], Q16: ['Q16_O02'], Q17: ['Q17_O01'], Q18: ['Q18_O01'], Q20: ['Q20_O06'],
    },
  },
  {
    id: 'C', title: 'Example C · Mrs Lee',
    summary: 'Dementia with stroke; walking aid; bathing difficulty; equipment; fictional bathroom scan.',
    scanRoom: 'Bathroom',
    spec: {
      ...FICTIONAL, Q01: ['Q01_O02'], Q02: 'Mrs Lee', Q03: ['Q03_O07'], Q04: ['Q04_O05'],
      Q06: ['Q06_O02'], Q07: ['Q07_O04'], Q08: ['Q08_O01', 'Q08_O03'], Q09: ['Q09_O03'], Q10: ['Q10_O02'],
      Q11: ['Q11_O02'], Q12: ['Q12_O01'], Q13: ['Q13_O02'], Q14: ['Q14_O03'],
      Q15: ['Q15_O01'], Q16: ['Q16_O02'], Q20: ['Q20_O06'],
    },
    assumptions: 'District, age and living arrangement chosen for demo; D7 does not specify them.',
  },
  {
    id: 'D', title: 'Example D · Your parent',
    summary: 'Confirmed dementia; family communication only; disagreement and reluctance.',
    spec: {
      ...FICTIONAL, Q01: ['Q01_O02'], Q03: ['Q03_O06'], Q04: ['Q04_O06'],
      Q06: ['Q06_O05'], Q07: ['Q07_O06'], Q08: ['Q08_O01'], Q09: ['Q09_O01'], Q10: ['Q10_O01'],
      Q11: ['Q11_O01'], Q12: ['Q12_O05'], Q13: ['Q13_O02'], Q14: ['Q14_O03'],
      Q15: ['Q15_O01'], Q16: ['Q16_O02'], Q20: ['Q20_O03'], Q23: ['Q23_O01', 'Q23_O03'],
    },
  },
];

const base = {
  ...FICTIONAL, Q01: ['Q01_O02'], Q03: ['Q03_O06'], Q04: ['Q04_O14'], Q06: ['Q06_O02'], Q09: ['Q09_O02'],
  Q10: ['Q10_O01'], Q11: ['Q11_O01'], Q12: ['Q12_O08'], Q13: ['Q13_O02'], Q14: ['Q14_O03'],
  Q15: ['Q15_O01'], Q16: ['Q16_O02'],
};

/** Validation-case fixtures (Batch 1 sheet 08). */
export const CASE_FIXTURES: Record<string, { spec: Spec; scan?: boolean; scanOnly?: boolean }> = {
  C01: { spec: { ...base, Q07: ['Q07_O03'], Q08: ['Q08_O01'] } },
  C02: { spec: { ...base, Q07: ['Q07_O02'], Q08: ['Q08_O02'], Q17: ['Q17_O01'], Q18: ['Q18_O01'] } },
  C03: { spec: { ...base, Q07: ['Q07_O04'], Q08: ['Q08_O01', 'Q08_O03'], Q11: ['Q11_O02'], Q12: ['Q12_O04'] } },
  C04: { spec: { ...base, Q07: ['Q07_O05'], Q08: ['Q08_O05'] } },
  C05: { spec: { Q01: ['Q01_O02'], Q05: ['Q05_O04'] } },
  C06: { spec: { ...base, Q07: ['Q07_O05'], Q08: ['Q08_O01'], Q16: ['Q16_O01'] } },
  C07: { spec: { ...base, Q07: ['Q07_O06'], Q08: ['Q08_O01'], Q20: ['Q20_O03'], Q23: ['Q23_O01'] } },
  C08: { spec: { ...base, Q04: ['Q04_O20'], Q07: ['Q07_O07'], Q08: ['Q08_O01'], Q21: ['Q21_O06'] } },
  C09: { spec: {}, scanOnly: true },
  C10: {
    spec: { ...base, Q07: ['Q07_O04'], Q08: ['Q08_O01'], Q15: ['Q15_O02'], Q24: ['Q24_O04'] },
  },
  C11: { spec: { ...base, Q07: ['Q07_O07'], Q08: ['Q08_O01'], Q25: ['Q25_O07'] } },
};
