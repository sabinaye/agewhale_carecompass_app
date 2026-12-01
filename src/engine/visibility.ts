// Prototype encoding of the prose "Show when" column (Batch 1 sheet 04) and the
// D9 §5 branching table. The JSON states these are prose, not executable; this is a
// reviewed-by-nobody prototype interpretation, documented in docs/FIELD_CONFIG.md.
import { anySelected, optionIds, selected } from './answers';
import type { Answers } from './types';

export const permissionOk = (a: Answers): boolean =>
  anySelected(a, 'Q05', ['Q05_O01', 'Q05_O02', 'Q05_O03']) && !permissionConflict(a);

/** A0 / D9 §5: self with proxy permission, or proxy with own-information permission. */
export function permissionConflict(a: Answers): boolean {
  const self = selected(a, 'Q01', 'Q01_O01');
  const proxy = anySelected(a, 'Q01', ['Q01_O02', 'Q01_O03', 'Q01_O04', 'Q01_O05', 'Q01_O06']);
  if (self && selected(a, 'Q05', 'Q05_O01')) return true;
  if (proxy && selected(a, 'Q05', 'Q05_O02')) return true;
  return false;
}

export const isSelf = (a: Answers): boolean => selected(a, 'Q01', 'Q01_O01');

/** Q08 diagnosed dementia OR unconfirmed memory/thinking changes (A2). */
export const dementiaPath = (a: Answers): boolean => anySelected(a, 'Q08', ['Q08_O01', 'Q08_O02']);

const VIS: Record<string, (a: Answers) => boolean> = {
  Q01: () => true,
  Q05: () => true,
  // Storyboard A2 asks the optional nickname with Q01, before Q05. Purged if Q05 is No.
  Q02: () => true,
  Q03: permissionOk,
  Q04: permissionOk,
  Q06: permissionOk,
  Q07: permissionOk,
  Q08: permissionOk,
  Q09: permissionOk,
  Q10: permissionOk,
  Q11: (a) => permissionOk(a) && dementiaPath(a),
  Q12: (a) => permissionOk(a) && dementiaPath(a),
  Q13: (a) => permissionOk(a) && dementiaPath(a),
  Q14: (a) => permissionOk(a) && dementiaPath(a),
  Q15: (a) => permissionOk(a) && dementiaPath(a),
  Q16: (a) => permissionOk(a) && dementiaPath(a),
  Q17: (a) => permissionOk(a) && dementiaPath(a) && (selected(a, 'Q08', 'Q08_O02') || selected(a, 'Q07', 'Q07_O02')),
  Q18: (a) =>
    permissionOk(a) && dementiaPath(a) &&
    (selected(a, 'Q07', 'Q07_O02') || anySelected(a, 'Q17', ['Q17_O01', 'Q17_O02', 'Q17_O03'])),
  Q19: (a) => permissionOk(a) && dementiaPath(a) && optionIds(a, 'Q07').length >= 2,
  Q20: (a) => permissionOk(a) && dementiaPath(a),
  Q21: (a) => permissionOk(a) && dementiaPath(a) && (selected(a, 'Q20', 'Q20_O01') || selected(a, 'Q07', 'Q07_O07')),
  Q22: (a) => permissionOk(a) && dementiaPath(a) && (selected(a, 'Q20', 'Q20_O02') || selected(a, 'Q07', 'Q07_O08')),
  Q23: (a) => permissionOk(a) && dementiaPath(a) && (selected(a, 'Q20', 'Q20_O03') || selected(a, 'Q07', 'Q07_O06')),
  Q24: (a) =>
    permissionOk(a) && dementiaPath(a) &&
    (selected(a, 'Q20', 'Q20_O04') || anySelected(a, 'Q07', ['Q07_O03', 'Q07_O04'])),
  Q25: (a) =>
    permissionOk(a) && dementiaPath(a) &&
    (selected(a, 'Q20', 'Q20_O05') || anySelected(a, 'Q07', ['Q07_O03', 'Q07_O07'])),
  Q26: (a) => permissionOk(a) && dementiaPath(a),
};

export const isVisible = (fieldId: string, a: Answers): boolean => VIS[fieldId]?.(a) ?? false;

export const visibleFields = (a: Answers): string[] => Object.keys(VIS).filter((f) => isVisible(f, a)).sort();
