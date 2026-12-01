# Care Compass prototype (fictional demonstration)

Mobile-first, interactive prototype of the Agewhale Care Compass intake and care plan journey, built to the approved journey storyboard (A1–D5), Batch 1 Master workbook (Q01–Q27), Deliverables 5, 7, 8 and 9, and the draft JSON config.

**Not for real use.** No live AI, no network calls, no real patient data processing, no clinical recommendations. Draft rules R01–R30 stay `enabled: false`. The app refuses to start if the config is marked production or any rule is enabled. All plan text is fixed demonstration content.

## Run

```bash
npm install
npm run dev          # http://localhost:5173 (mobile view; desktop shows a 390×844 frame)
npm run build        # dist/index.html: single self-contained file, open from disk
npm test             # 29 engine/store checks incl. workbook cases C01–C11
npm run e2e          # builds, then 9 Playwright browser tests (first run: npx playwright install chromium)
```

## Try it

- **Home → Create a care plan**: the full adaptive flow (A2 → B6 → C1 → D).
- **Cases** (top strip): Mrs Lee pathway A / C, home-scan-only pathway B, D7 Examples A–D, validation cases C01–C11. A loaded case opens at review, and every answer stays editable.
- **Settings**: text size up to 150%, developer view (question IDs, wire payload, gates, internal plan metadata), simulated generation failure, optional "keep demo data after reload" (sessionStorage, off by default), and reset.
- **Cases → Run automated checks**: the same C-case suite, in the app.

## Layout

| Path | Contents |
|---|---|
| `src/config/draft-config.json` | Deliverable 9 JSON, unmodified (verified identical to workbook sheets 04, 05, 08) |
| `src/config/fields.ts` | Typed access + presentation metadata (exclusive options, self wording, hints) |
| `src/engine/visibility.ts` | Prototype encoding of sheet 04 "Show when" |
| `src/engine/screens.ts` | Screen ↔ field mapping, adaptive path, progress, Continue routing |
| `src/engine/gates.ts` | Permission → safety → contradiction → scope gates (D8 §4 order) |
| `src/engine/plan.ts`, `content.ts` | D7 nine-section plan shell, fixture text, D9 result envelope |
| `src/engine/scan.ts` | Simulated scan fixtures (no camera, no score) |
| `src/fixtures/` | Scenarios and executable C-case checks |
| `src/state/store.tsx` | In-memory state, dependent-answer stash, plan history |
| `docs/` | Field config, deviations and mismatch report, test report, screenshots |
