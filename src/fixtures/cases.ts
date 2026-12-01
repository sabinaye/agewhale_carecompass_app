// Executable checks for workbook validation cases C01–C11 plus extra edge cases asked
// for in the prototype brief. Shared by the unit tests and the in-app test runner.
import { CONFIG } from '../config/fields';
import { buildPlan, type Plan } from '../engine/plan';
import { evaluateGates } from '../engine/gates';
import { onContinue, screenPath } from '../engine/screens';
import { buildPayload } from '../engine/payload';
import { simulateScan } from '../engine/scan';
import { CASE_FIXTURES, SCENARIOS, answersFrom } from './scenarios';
import type { Answers } from '../engine/types';

export interface CaseResult { id: string; title: string; pass: boolean; checks: { label: string; ok: boolean }[] }

const plan = (a: Answers, scan = false) =>
  buildPlan({ answers: a, scan: scan ? simulateScan('Bathroom', 'hh_demo', '2026-11-20', 1) : null, now: '2026-12-01' });

const text = (p: Plan) => JSON.stringify(p).toLowerCase();

function run(id: string, title: string, checks: [string, boolean][]): CaseResult {
  const c = checks.map(([label, ok]) => ({ label, ok }));
  return { id, title, pass: c.every((x) => x.ok), checks: c };
}

const wb = (id: string) => CONFIG.validation_cases.find((c) => c.Case === id)!;
const fx = (id: string) => answersFrom(CASE_FIXTURES[id].spec);

export function runAllCases(): CaseResult[] {
  const out: CaseResult[] = [];

  { const a = fx('C01'); const p = plan(a);
    out.push(run('C01', wb('C01').Inputs, [
      ['Plan generated without a scan', !!p.plan_id && !p.scan_included],
      ['No product section (not requested)', p.products === null],
      ['Services section present (requested)', p.services !== null],
      ['Diagnosis label confirmed', p.diagnosis_status === 'reported_confirmed'],
    ])); }

  { const a = fx('C02'); const p = plan(a);
    out.push(run('C02', wb('C02').Inputs, [
      ['Suspected/unconfirmed label', p.diagnosis_status === 'reported_unconfirmed'],
      ['Suspected notice shown in safety section', p.safety.some((s) => s.includes('has not been confirmed'))],
      ['Refusal respected: no-pressure step present', p.modules[0]?.steps.some((s) => s.includes('do not pressure'))],
      ['No service cards (not requested)', p.services === null && p.service_ids.length === 0],
      ['Does not state a diagnosis', !text(p).includes('has dementia')],
    ])); }

  { const a = fx('C03'); const p = plan(a);
    out.push(run('C03', wb('C03').Inputs, [
      ['Equipment module present', p.modules.some((m) => m.goal_id === 'Q07_O04')],
      ['Stroke treated as context only', p.limitations.some((l) => l.includes('stroke') && l.includes('does not provide treatment'))],
      ['Specific products withheld (fit unknown)', p.products?.message.includes('withheld') === true && p.product_ids.length === 0],
      ['No rehabilitation programme', !text(p).includes('rehabilitation programme') && !text(p).includes('exercise')],
    ])); }

  { const a = fx('C04'); const p = plan(a); const g = evaluateGates(a);
    out.push(run('C04', wb('C04').Inputs, [
      ['Scope gate: out of scope', g.scope === 'out_of_scope'],
      ['No personalised plan', p.status === 'out_of_scope' && p.plan_id === null && p.modules.length === 0],
      ['Route skips dementia screens to review', screenPath(a).join() === 'F00,F00P,F01,F02,F03,F08'],
    ])); }

  { const a = fx('C05'); const p = plan(a); const g = evaluateGates(a);
    out.push(run('C05', wb('C05').Inputs, [
      ['Permission blocked', g.permission === 'blocked'],
      ['A3 (Q05) Continue routes to blocked state', (() => { const r = onContinue(a, 'F00P'); return r.kind === 'go' && r.to === 'BLOCKED'; })()],
      ['No health fields visible / sent', buildPayload(a).every((x) => ['Q01', 'Q05'].includes(x.field_id) || (x.field_id === 'Q02' && x.state === 'skipped'))],
      ['No plan', p.status === 'permission_blocked' && p.plan_id === null],
    ])); }

  { const a = fx('C06'); const p = plan(a);
    out.push(run('C06', wb('C06').Inputs, [
      ['F05 Continue routes to safety interruption', (() => { const r = onContinue(a, 'F05'); return r.kind === 'go' && r.to === 'F10'; })()],
      ['Routine plan withheld', p.status === 'safety_interruption' && p.plan_id === null],
      ['No modules or cards', p.modules.length === 0 && !p.services && !p.products],
    ])); }

  { const a = fx('C07'); const p = plan(a);
    out.push(run('C07', wb('C07').Inputs, [
      ['Family module only', p.modules.length === 1 && p.modules[0].goal_id === 'Q07_O06'],
      ['No product or service cards', p.products === null && p.services === null],
    ])); }

  { const a = fx('C08'); const p = plan(a);
    out.push(run('C08', wb('C08').Inputs, [
      ['Partial plan', p.status === 'partial'],
      ['Unknown district listed as missing', p.missing.some((m) => m.field_id === 'Q04')],
      ['Unknown cost preference listed', p.missing.some((m) => m.field_id === 'Q21')],
      ['No local eligibility claim', !text(p).includes('you are eligible') && !text(p).includes('eligible for')],
    ])); }

  { // Scan-only: no recipient answers, so the plan engine must refuse.
    const p = plan({}, true);
    out.push(run('C09', wb('C09').Inputs, [
      ['No personalised plan from scan alone', p.plan_id === null && p.modules.length === 0],
      ['Status is a non-plan state', p.status === 'permission_blocked'],
    ])); }

  { const a = fx('C10'); const p = plan(a);
    out.push(run('C10', wb('C10').Inputs, [
      ['Monitoring refusal acknowledged', p.products?.notes.some((n) => n.includes('Monitoring devices are excluded')) === true],
      ['Wandering raised as separate consideration', p.additional.some((x) => x.rule_ids.includes('R11') && x.text.includes('respected'))],
      ['No tracking/monitoring product suggested', !/gps|tracker|tracking device/.test(text(p)) && p.product_ids.length === 0],
    ])); }

  { const a = fx('C11'); const p = plan(a);
    out.push(run('C11', wb('C11').Inputs, [
      ['Financial module present', p.modules.some((m) => m.goal_id === 'Q07_O07')],
      ['States eligibility not confirmed', text(p).includes('does not confirm eligibility')],
      ['Unknown application status listed', p.missing.some((m) => m.field_id === 'Q25')],
      ['Partial (demo content unavailable)', p.status === 'partial'],
    ])); }

  // ---- Extra edge cases from the prototype brief ----
  { const a = answersFrom({ ...CASE_FIXTURES.C01.spec, Q08: ['Q08_O01', 'Q08_O02'] });
    const r = onContinue(a, 'F03');
    out.push(run('X01', 'Conflicting diagnoses (Q08 both)', [
      ['F03 asks for clarification', r.kind === 'clarify'],
      ['Generation blocked', !evaluateGates(a).canGenerate],
    ])); }

  { const a = answersFrom({ ...CASE_FIXTURES.C01.spec, Q07: ['Q07_O02'], Q17: ['Q17_O01'] });
    const r = onContinue(a, 'F05');
    out.push(run('X02', 'C19-style: Q08 diagnosed vs Q17 not arranged', [
      ['F05 asks for clarification', r.kind === 'clarify'],
      ['Plan withheld', plan(a).plan_id === null],
    ])); }

  { const a = fx('C01');
    out.push(run('X03', 'Optional details all skipped', [
      ['Plan still generated', !!plan(a).plan_id],
      ['Skipped optional fields sent as skipped', buildPayload(a).some((x) => x.field_id === 'Q20' && x.state === 'skipped')],
    ])); }

  { const a = answersFrom({ ...CASE_FIXTURES.C01.spec, Q07: ['Q07_O03', 'Q07_O06'], Q19: ['Q07_O06'] });
    const p1 = plan(a);
    const b = answersFrom({ ...CASE_FIXTURES.C01.spec, Q07: ['Q07_O03'], Q19: ['Q07_O06'] });
    const p2 = plan(b);
    out.push(run('X04', 'Changing goals and priority', [
      ['Priority goal ordered first', p1.modules[0].goal_id === 'Q07_O06'],
      ['All selected goals kept', p1.modules.length === 2],
      ['Removed goal no longer appears', p2.modules.every((m) => m.goal_id !== 'Q07_O06')],
      ['Q19 hidden with one goal and excluded from payload', !buildPayload(b).some((x) => x.field_id === 'Q19')],
    ])); }

  { const a = answersFrom({ ...CASE_FIXTURES.C01.spec, Q16: ['Q16_O03'] });
    const s = answersFrom({ ...CASE_FIXTURES.C01.spec, Q26: 'He went missing this morning' });
    const u = answersFrom({ ...CASE_FIXTURES.C01.spec, Q07: ['Q07_O08'], Q22: ['Q22_O04'] });
    out.push(run('X05', 'Safety interruption variants (S01/S02/Q22)', [
      ['Q16 not sure interrupts', plan(a).status === 'safety_interruption'],
      ['Concerning free text interrupts', plan(s).status === 'safety_interruption'],
      ['Q22 urgent interrupts', plan(u).status === 'safety_interruption'],
    ])); }

  { const scen = SCENARIOS.find((s) => s.id === 'B')!; const p = plan(answersFrom(scen.spec));
    out.push(run('X06', 'Unknown district (Example B)', [
      ['Missing district explained', p.missing.some((m) => m.field_id === 'Q04')],
      ['Partial status', p.status === 'partial'],
    ])); }

  { const a = answersFrom({ ...CASE_FIXTURES.C01.spec, Q01: ['Q01_O01'], Q05: ['Q05_O01'] });
    const r = onContinue(a, 'F00P');
    out.push(run('X07', 'Self with proxy permission', [
      ['A3 asks for clarification', r.kind === 'clarify'],
      ['No sensitive fields visible', !buildPayload(a).some((x) => x.field_id === 'Q08')],
    ])); }

  { const spec = SCENARIOS.find((s) => s.id === 'LEE-C')!.spec;
    const a = answersFrom(spec);
    const pa = plan(a, false);
    const pc = plan(a, true);
    const daily = (p: Plan) => p.modules.find((m) => m.goal_id === 'Q07_O05');
    out.push(run('X08', 'Three pathways: Mrs Lee basic only (A) vs basic + scan (C)', [
      ['A: plan generated without scan', !!pa.plan_id && !pa.scan_included],
      ['A: "Reduce fall risk during bathing" card, with scan prompt', daily(pa)?.cards[0]?.title === 'Reduce fall risk during bathing' && daily(pa)?.scanPrompt === true],
      ['C: same finding becomes "Make the route to the shower safer"', daily(pc)?.cards[0]?.title === 'Make the route to the shower safer' && daily(pc)!.cards[0].fromScan],
      ['C: interpreted through walking aid, bathing and fall', /walking aid.*bathing.*fallen/.test(daily(pc)!.cards[0].why)],
      ['Priority goal (daily care) first', pc.modules[0].goal_id === 'Q07_O05'],
      ['Appliance routine card, no monitoring devices', daily(pc)!.cards.some((c) => c.title.includes('appliance') && c.steps[0].includes('without monitoring'))],
      ['Products withheld with missing fit facts', pc.products?.missingFacts.includes('Bathroom measurements') === true],
      ['Service listing is labelled fictional demo, no real IDs', !!pc.services?.listing && pc.service_ids.length === 0],
      ['No gendered pronoun inferred from name', !/\b(she|her|he|his)\b/i.test(JSON.stringify(pc.modules))],
    ])); }

  { const p = plan({}, true);
    out.push(run('X09', 'Pathway B: scan only', [
      ['Scan alone never yields a personalised plan', p.plan_id === null && p.modules.length === 0],
    ])); }

  return out;
}
