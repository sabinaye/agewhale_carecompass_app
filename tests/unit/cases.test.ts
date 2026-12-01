import { runAllCases } from '../../src/fixtures/cases';

describe('Workbook validation cases and edge cases', () => {
  for (const r of runAllCases()) {
    it(`${r.id} — ${r.title}`, () => {
      const failed = r.checks.filter((c) => !c.ok).map((c) => c.label);
      expect(failed).toEqual([]);
    });
  }
});
