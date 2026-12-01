# Deviations, discrepancies and unimplemented items

## A. Storyboard handoff: mismatches found and fixed

| # | Was | Now |
|---|---|---|
| 1 | Q01 + Q05 on one screen; Q02 after the gate | A2 Q01+Q02 → A3 Q05 → A4 Q03+Q04 |
| 2 | "Step n of 6", D5 stage names | "Step n of 5 · Profile / Situation / Daily life / Memory & care / Priorities"; Review not counted |
| 3 | Scan chosen inside Review; Review button "Generate care plan" | B6 Review → Continue → C1 → C3 "Yes, include / Not now" → Generate (D1) |
| 4 | No in-flow scan invitation | C1 with equal-weight "Scan a room" / "Continue without a scan", permission reminder, saved-scan option |
| 5 | Scan score "not shown" | "Reference safety score · Demo value · not a clinical measure"; no number is invented |
| 6 | No AI chip; footer reworded | Chip "AI-generated (simulated)"; footer verbatim from D7 |
| 7 | No service card | "Fictional demonstration listing" + "Book · placeholder" (no reservation) |
| 8 | Products lacked missing facts and Edit | "We need a few details…" list + Edit information |
| 9 | Consultation copy | "Not yet available in this testing version" |
| 10 | Daily care goal was "demo content unavailable" | Storyboard cards; scan finding interpreted against needs (pathway C) or scan prompt (pathway A) |
| 11 | D5 palette #12758D | #387896 / #EAF4F8 / #13414F / #F2F2F7, 16px radius, 390×844 desktop frame |
| 12 | Plain radio lists | Mobility line illustrations, chips (Q12, Q14), segmented Yes/No/Not sure (Q13, Q16) |
| 13 | Demo was D7 Example C only | Mrs Lee extended fixture + pathway A/B/C launchers |
| 14 | "Browse resources", generic Home | "Explore resources"; storyboard Home copy |

## B. Source conflicts: conservative choice made, needs your decision

1. **Q02 before Q05.** The storyboard and handoff put Q02 before Q05; sheet 03 A0 says Q05 comes before *any* other profile information. I followed the storyboard. If Q05 = No / not sure, Q02 is deleted.
2. **Q21–Q26 visibility.** The handoff says "only when chosen in Q20". Sheet 04 also reveals them from Q07 goals; for example, Q22 is the urgent-caregiver check when the "caregiver wellbeing" goal is picked. I kept sheet 04 and labelled F07 "Proposed design". F07 is skipped when no card applies.
3. **Q27 actions.** The workbook says "Edit answers / Generate care plan / Save profile only". The storyboard B6 uses "Continue / Save profile only", with Generate at C3/C1. I followed the storyboard.
4. **"AI-generated" chip and footer.** The handoff mandates both, but nothing in this prototype is AI-generated. The chip reads "AI-generated (simulated)", and the D1 screen states that fixed text is used.
5. **Fictional service listing inside the plan.** The original prototype prompt said example listings must stay separate from the plan; the storyboard D4 shows one in the plan. I followed the storyboard. It is shown only when a Hong Kong district is known and is labelled fictional everywhere.
6. **Plan text not in D7.** "Make the route to the shower safer", "Reduce fall risk during bathing", "Agree a routine for appliance checks" and the wet-floor step come from the storyboard; storyboard pronouns ("her") are replaced with neutral wording. Everything else is D7 text. Goals with no fixture text (understanding, financial, not sure, other) show "Demo content unavailable" rather than invented guidance.
7. **Persistence.** The brief asked for persistent session state; D5 says memory only. State persists across all in-app navigation. Persistence across reloads is opt-in (sessionStorage, off by default).
8. **Self wording.** For Q01 = Myself, the question stems for Q02–Q04 and Q09–Q13 change "they/their" to "you/your". Option labels are unchanged. Q07 "Support for my own wellbeing as a caregiver" stays visible for self.
9. **Additional considerations** (falls, medication, getting lost, appliances while alone) use draft wording that has had no review. Each is labelled as outside the selected goals.
10. **Safety copy** is placeholder text marked "pending professional sign-off". It gives location-neutral emergency guidance, and no Hong Kong numbers are shown until they are verified.
11. **Scan staleness threshold** (90 days) is a placeholder pending review by the scanner owner.
12. **"When to seek help"** lines from the D7 guidance-card pattern are not shown, because no approved escalation wording exists for them.

## C. Not implemented

- Real scanner UI: the scan screens are marked "Proposed UI". "Upload instead" is text only.
- Multiple households: a single-workspace fallback is labelled. Care circle and sharing are not built.
- Returning-user flow is simplified: profile answers are pre-filled with a "check it is still correct" banner; goals, Q16 and optional answers are asked again.
- Traditional Chinese.
- "+ N more options" collapsing (storyboard B1/B2) and "most-used districts first": all options are shown, with district search.
- Real PDF generation: "Export PDF*" uses the browser print dialog.
- Q01 "Other" free-text clarification of permission.
- Server-side gates, auth, audit and idempotency keys: modelled in the client only.
- The research report PDF could not be read in this environment; its content is covered through Deliverables 5/7/8/9.
- Timed usability testing: the "about N min" figure is elapsed time, not a measured completion time.
