# Phase 4 — Food Scenario Lab

Base: approved/released Phase 3 Main merge `ed573b3b3faf66627abe7abfad1131214785546d`, identical source tree to PR #16. Isolated branch and owner-only review; no changes to production hosting, identity, quotas or databases.

## User workflow and shared decision logic

Plan now provides three compact local workspace entries: **My Week** (existing planning/adaptation), **Explore Alternatives** (this Food Scenario Lab), **Smart Basket** (directly opens the existing Smart Shopping basket workspace). Existing five main navigation items and shopping entry remain. Only one workspace is shown rather than stacking three large forms; selected week is shared. Day/date navigation remains in Plan; existing mobile, tablet and desktop layouts remain.

Explore Alternatives → choose what changed at home → enter the scenario-specific parameters → Preview alternative → compare → edit settings, keep individual proposed planner/portion changes, keep original, or explicitly apply. The independent scenario uses the existing adaptive preferences and bounded planner, the same meal reservation ledger, shared whole-package historical AUD estimates, confirmed nutrition coverage and eligibility. No external calls, new model, solver, service, persistent scenario data or duplicate stock rules. Where only quantities change, the same existing allocation/forecast engine evaluates scaled meals directly. No planning preview writes actual data. Generating scenarios is an explicit local action, one bounded search at most per preview (household scales and compares directly); no requery per render.

Implemented scenarios:
- **Budget change:** hypothetical weekly AUD limit; budget-weighted menu, actual/known projected comparison, honest incomplete or over-budget flag. Saving the target weekly limit is a separate explicitly checked option, default off; monthly budget is never changed.
- **Cuisine change:** choose actual recipe-library region or Chinese/Southeast Asian groups, including available Sichuan, Dongbei, Japanese, Korean, Mediterranean, Italian, Indian and Australian. Shared eligibility filter; if no eligible replacement, retain original and identify unresolved slot.
- **Household change:** scales already planned, eligible, unfinished and unlocked meals to the requested 1–20 servings; keeps recipe identities and global household preference. Explicit dietary restrictions requiring allergen review, unavailable or nonstandard recipes are retained and flagged, not silently scaled. No invented allocation.
- **Schedule change:** select actual date and meal slot, explicitly choose eat out, skip, add a home meal, or quick meal (maximum prep time). Eat-out/skip creates or updates only the selected intent and reoptimises remaining unlocked planned meals; prior identical intent is a no-op. Home/quick specifically changes the selected slot, including explicitly changing an existing dine-out/skip, while preserving unrelated cells. An unavailable/restricted/too-long suggestion restores original intent or leaves it open and is flagged. Locked/completed/past slots cannot be targeted.
- **Pantry challenge:** choose valid start/end within selected week; prioritize safe compatible stock and fewer needs within the range. Preserve outside-range and protected meals; explicitly opt in to fill open meal slots within the challenge period (off by default). No promise to use all foods or prevent expiry.
- **Balanced eating:** available food group variety and data completeness influence the shared model. No medical assessment, allergen guarantee, weight-loss prescription or invented nutrition values. Unknown group coverage is displayed as not recorded.

Original and proposed forecasts include known extra grocery amounts, unknown line counts, missing groups and quantity changes, projected known budget and unchanged actual spending, stock reservation/availability changes and reviewed nutrition coverage, reasons per affected meal. Package-rounded historical estimates display basis/source/date and unknown prices remain explicit. Costs may be compared as a difference only at identical date/slot/serving scope and complete grocery price coverage. Household or schedule change can legitimately change scope; separate totals remain visible but no like-for-like savings number is shown. No claims of future actual prices or personal health outcome.

Apply compares a full local state/recipe/date snapshot, recomputes the exact candidate and proposed forecast, verifies protected meals, and updates only the approved meal rows and derived shopping using the existing reconciler. No actual food deduction or purchase/waste/spend record, manual shopping/legacy purchases preserved. Existing global guarded Undo plus immediate scenario Undo are available only while the applied state remains exact. It is not a persistent audit history for undo after reload and it does not override another device's conflict. Existing account sync and conflict mechanisms are unchanged.

## Fixed synthetic household evidence

The same mixed pantry fixture used in earlier phases, with eight additional planned meals, a prior/outside-week meal, locked/completed/eating-out entries and deliberately incomplete recorded prices was exercised. Original known planned AUD18 is a partial estimate, not a complete cost. Example results:

| Scenario | Changed meal rows | Proposed known partial AUD | Unknown price lines | Missing groups | Unresolved slots |
| --- | ---: | ---: | ---: | ---: | ---: |
| Budget AUD24 | 8 | 8 | 10 | 12 | 0 |
| Japanese | 7 | 12 | 18 | 19 | 1 |
| Three people | 7 | 26 | 12 | 16 | 0 |
| Eat out selected dinner | 8 | 4 | 13 | 14 | 0 |
| Pantry two-day range | 5 | 4 | 16 | 17 | 0 |
| Balanced | 8 | 6 | 18 | 20 | 0 |

None of these incomplete costs imply savings. The cuisine fixture keeps one unfulfilled slot rather than inventing a recipe. Household changes portions only (recipe identity and household setting stay intact); meal coverage change is explicitly marked incomparable. Tests cover immutability, six scenarios, three schedule types plus quick, kept cells, constraints and unsafe dates, actual six-egg shared ledger (earlier fixture), protected records, optional weekly budget saving, stale state/date/recipe and manipulated proposal. Browser acceptance uses actual built Plan in isolated synthetic 390/768/1440 CSS viewports, full UI control flow, applying and undoing budget/portion/schedule and keeping other previews; direct basket workspace, same-account synthetic stale refresh and prior Adaptive/Smart Basket regressions. This is not live Firebase or physical-device verification. No provider spend, new auth/db/service or production change.

Phase 5 whole-product UI/help/art/cloud-device acceptance is intentionally separate.
