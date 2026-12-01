# Field, screen and branch configuration (prototype)

Labels and options come verbatim from `src/config/draft-config.json` (option IDs `Qnn_Onn`). I diffed the JSON against Batch 1 Master sheets 04, 05 and 08: there are no differences.

## Screens → questions

| Storyboard | Internal | Title | Fields | Progress |
|---|---|---|---|---|
| A1 | home | Home | — | — |
| A2 | F00 | New care plan | Q01, Q02 | Step 1 of 5 · Profile |
| A3 | F00P | Before you share health information | Q05 | Step 1 of 5 · Profile |
| A4 | F01 | About the person | Q03, Q04 (search) | Step 1 of 5 · Profile |
| B1 | F02 | Your situation | Q08, Q06, Q09, Q10 | Step 2 of 5 · Situation |
| B2 | F03 | Your situation | Q07 | Step 2 of 5 · Situation |
| B3 | F04 | Daily life | Q11 (illustrated tiles), Q12 (chips), Q13 (segmented), Q14 | Step 3 of 5 |
| B4 | F05 | Memory and care | Q15, Q16, Q17*, Q18* | Step 4 of 5 |
| B5 | F06 | Your priorities | Q19*, Q20 | Step 5 of 5 · Priorities |
| B5 details | F07 | Optional details (*Proposed design*) | Q21–Q25*, Q26 | Step 5 of 5 · Priorities · optional |
| B6 | F08 | Review (Q27) | summary + Edit links | Review · elapsed minutes (not a measured claim) |
| C1–C3 | SCAN | Home scan (optional) | include / not now | not counted |
| D1 | F11 | Generating | checklist, cancel, failure + retry | — |
| D2–D5 | plan route | Care plan | D7 shell sections 1–9 | — |
| — | BLOCKED | Permission needed | Q05 = No / not sure | — |
| — | F09 | Profile saved (out of scope) | Example E copy | — |
| — | F10 | Mock escalation state | Q16 Yes/Not sure, Q22 urgent, flagged free text | — |

## Visibility (prototype encoding of sheet 04 prose)

| Field | Visible when |
|---|---|
| Q01, Q02, Q05 | always (Q02 deleted if Q05 = O04) |
| Q03, Q04, Q06–Q10 | Q05 ∈ {O01, O02, O03} and no self/proxy conflict |
| Q11–Q16, Q20, Q26 | + Q08 ∋ O01 or O02 (dementia path) |
| Q17 | dementia path and (Q08 ∋ O02 or Q07 ∋ O02) |
| Q18 | dementia path and (Q07 ∋ O02 or Q17 ∈ {O01, O02, O03}) |
| Q19 | dementia path and ≥ 2 Q07 goals; options = chosen Q07 IDs + `Q19_UNKNOWN` |
| Q21 | Q20 ∋ O01 or Q07 ∋ O07 |
| Q22 | Q20 ∋ O02 or Q07 ∋ O08 |
| Q23 | Q20 ∋ O03 or Q07 ∋ O06 |
| Q24 | Q20 ∋ O04 or Q07 ∋ O03/O04 |
| Q25 | Q20 ∋ O05 or Q07 ∋ O03/O07 |
| F07 shown | any of Q21–Q25 visible, or a Q20 topic other than "No, continue" chosen |

**Exclusive options:** Q08 O11/O12 · Q10 O08/O09 · Q12 O08/O09 · Q14 O03/O04 · Q15 O09/O10 · Q18 O05/O06 · Q20 O06 · Q21 O06/O07 · Q23 O07 · Q24 O10 · Q25 O07/O08. Q07 "Not sure where to start" may coexist with other goals.

**Wire states:** "Not sure" → `unknown`, "Prefer not to say" → `declined`, "Not applicable" → `not_applicable`, visible optional left blank → `skipped`. Hidden fields are omitted.

## Gates (D8 §4 precedence)

1. **Permission.** Q05 O04 → BLOCKED, and all answers except Q01/Q05 are deleted. Self + "Yes", or proxy + "own information", → clarify.
2. **Safety.** Q16 O01/O03 → F10 on leaving B4. Q22 O04, or Q26/Other text that matches a prototype keyword list → F10 on leaving F07. Generation stays blocked while the concern is current; there is no acknowledgement-to-continue.
3. **Contradictions.** Q08 O01+O02, Q08 O01 vs Q17 O01/O03, and Q08 O02 vs Q17 O04 → clarify (never auto-resolved).
4. **Scope.** No Q08 O01/O02 → save-only review → F09.
5. **Required fields** must be answered.

## Changing answers

If a change would hide answered fields, a dialog lists them first. Confirmed removals go to a stash. When the branch returns, the old answer is offered as "Use previous answer / Answer again", never re-applied silently. Q19 resets if its goal is removed from Q07.
