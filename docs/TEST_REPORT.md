# Test report

Run on 2026-12-01: `npm test` (29 passed) and `npm run e2e` (9 passed, no console errors).

## Engine checks (workbook sheet 08 + brief edge cases)

| Case | Result | What is asserted |
|---|---|---|
| C01 | Pass | Plan without scan; services section; no products; confirmed label |
| C02 | Pass | Unconfirmed label + suspected notice; no-pressure step; no service cards; no diagnosis stated |
| C03 | Pass | Stroke as context only; products withheld; no rehabilitation or exercise content |
| C04 | Pass | Out of scope; no plan; route skips dementia screens |
| C05 | Pass | Permission blocked; only Q01/Q05 (+ skipped Q02) in payload; no plan |
| C06 | Pass | B4 → safety interruption; no plan or cards |
| C07 | Pass | Family module only; no product or service cards |
| C08 | Pass | Partial; unknown district and cost listed; no eligibility claim |
| C09 | Pass | Scan alone yields no personalised plan |
| C10 | Pass | Monitoring refusal acknowledged; wandering raised separately; no tracker |
| C11 | Pass | "Does not confirm eligibility"; unknown application status listed |
| X01–X07 | Pass | Conflicting diagnoses, Q08 vs Q17, optional skipping, goal changes and priority, safety variants (Q16 unsure, free text, Q22 urgent), unknown district, self + proxy permission |
| X08 | Pass | Mrs Lee: pathway A "Reduce fall risk during bathing" + scan prompt vs pathway C "Make the route to the shower safer"; priority first; neutral pronouns |
| X09 | Pass | Pathway B never yields a plan |

## Store tests

Exclusive options (C15); cascading removal and stash Q08 → Q17 → Q18 with explicit restore; Q19 reset; Q05 purge; back keeps answers; review → scan → generate order; no duplicate plan on identical input; edits make earlier plans historical (C13); scan include / not now; fictional cases never overwrite.

## Browser tests (Chromium, 390×844 unless stated)

- Manual journey by real clicks: inline validation, heading focus, "Step n of 5" labels, district search, back keeps answers, skip optional, C1 "Continue without a scan" → plan.
- Pathway C: scan inside the flow, Generate disabled until include / not now is chosen, D1 checklist, interpreted guidance, fictional listing, consultation placeholder.
- Pathway B: Demo value score label, "not a clinical measure", invitation card, no plan.
- Gates: consent denied, safety (no acknowledge button), non-dementia save-only.
- Warning dialog before removing dependent answers.
- Keyboard: Space and arrow keys select radio cards.
- No horizontal overflow at 320, 390 and 430 px with 150% text.

Found and fixed during testing: the segmented-control checkmark (a CSS `::before`) leaked into the screen-reader name ("✓No"); demo-strip buttons rendered invisible.

## Not verified

Real screen-reader passes (VoiceOver/TalkBack), colour-contrast tooling for every state, Safari/Firefox, and timed completion with volunteers. Screenshots are in `docs/screenshots/`.
