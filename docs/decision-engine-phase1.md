# SpoonHop — Intelligent Meal Planning & Household Food Optimisation
## Phase 1: decision foundation, 31 December 2026

**Eat well. Spend wisely. Waste less.** This candidate starts at exact Main
`906865f062e0e594719505f27ce8c85cfd2c0830`. It is an independent development
branch and owner-only review, not a public release or a second kitchen data
store. Phases 2–5 remain separate.

### Audit and reuse

| Existing source | Phase 1 decision |
| --- | --- |
| `model.ts` / `business.ts` | Retain one exact-product, batch-aware allocation ledger for reservations, planned deficits, actual cooking and shopping. Index compatible batches once per allocation; expose the dated deficits produced by that same allocation. Preserve exact-first ordering, expiry and generic/processed-food rules. No persisted fields added. |
| `shoppingPurchaseEvidence` / `weeklyFinance.ts` | Reuse actual AUD purchase events and the latest compatible receipt evidence. Index history once per context; keep market, exact identity, units, observed date, unknowns, recorded proportional estimates and verified whole-pack estimates. No scraping, invented price, sale inference or FX conversion. |
| `recommendationPolicy.ts` / reviewed recipes / AFCD `nutrition.ts` | Reuse explicit meal-slot eligibility, dietary avoidance and local nutrient estimates. Add conservative negative evidence for obvious named legacy ingredients (e.g. cheese and dairy, flour and gluten). Unknown labels, optional ingredients and cross-contact still require review. Allergy-sensitive automatic suggestions still require explicit review. |
| `weeklyPlanner.ts` / `todayMeals.ts` | Existing Create My Week/Today callers now run one local Decision Engine context; remove duplicated prefix allocation, history rescans and candidate-ranking implementation. Retain review/apply, stale snapshot validation, existing storage, shopping reconciliation and protected cells. |
| `todayDiscovery.ts` / `companion.ts` | Existing discovery and companion purchase estimates use the same compatible, package-aware purchase estimator. Browse, standalone dish ideas and actual usage retain their current distinct purposes. |
| `WeeklyPlannerPanel.tsx` | Keep existing Plan entry, preview, manual change, apply and no-change actions. Add a collapsed “How was this menu chosen?” explanation and contextual rationale inside existing Adjust controls; a work-limit partial plan remains explicit. No new navigation or major UI redesign. |

The previous weekly forecast subtracted two truncated chronological allocations.
That could say an earlier generic need was covered by stock already assigned to
a later exact product. The new weekly forecast filters dated missing quantities
from the same complete reservation result used by the shopping list. Other
weeks' unmet needs remain separate and are identified in the preview.

### One local Decision Engine interface

`createDecisionEngine(state, recipes, preferences, householdDate)` constructs
an immutable read context. It indexes eligible recipes by slot, reviewed
nutrition by recipe, recorded receipt evidence, actual weekly spending and
personal feedback. `evaluate(meals)` returns an allocation, the selected week's
ingredient deficits, the historical-price basket forecast, and other dates'
deficits. `rank` compares candidates using that evaluation. `summarize`
provides the evidence for disclosure. Future Adaptive Meal Intelligence,
Smart Basket and Food Scenario Lab will call this context rather than invent
an alternative inventory, price or nutrition ledger. Those modules are **not
implemented yet**.

**Hard constraints.** A suggested recipe must meet slot, explicit avoid,
selected cuisine and specified preparation-time rules, and the existing
conservative allergen-review rule. A forced draft dish does not bypass those
rules. Retained locked, completed, intentionally skipped/eating-out, past
and out-of-period cells are not rewritten. Qualifying batch quantity can
only be allocated once; use-by and overdue best-before batches are excluded
from automatic reservations at each meal's date. An expired batch may create
a missing ingredient, never a recommendation to use that batch. Unverified
package sizes, unit conversions, unknown costs and unreviewed nutrition are
not filled in. Preview has no side effects. Apply verifies a fingerprint of
the live household snapshot, recomputes the draft, and rejects discrepancies;
it changes planned meals and linked shopping only (plus explicitly reviewed
weekly limit). Existing actual use/purchase transactions remain authoritative.

**Soft objectives.** Bounded, deterministic greedy comparisons favor stock
coverage, near-date usable stock, grocery reuse, known budget evidence,
compatible whole packs, preparation time, food-group/cuisine variety,
reviewed nutrition metadata, favourites and recorded feedback/recent meals.
The score is a preference heuristic, not a mathematical global optimum or a
medical recommendation. Missing prices do not earn a fictitious zero cost.
Known budget overspend is not presented as affordable; under Budget friendly,
known-over-limit candidates that create extra demand remain open rather than
auto-selected. Intentional user-selected alternatives still show the truthful
forecast. Monthly AUD pressure is a soft check only when the entire selected
week is in one month; no legacy foreign-currency budget conversion. Existing
monthly values and actual purchase history never change.

**Work limits.** At most 5,000 candidate evaluations and 450,000 deterministic
ledger-work proxy units per generation. Admission is for a complete slot's
candidate set: if insufficient, the planner does not silently sample the set
or truncate actual stock; it leaves remaining suggestions open, retains saved
meals, shows a work-limit notice and permits manual planning. These are
algorithmic limits, not a millisecond or physical-device SLA.

### Reproducible comparison

Run:
```sh
node --experimental-strip-types scripts/benchmark-decision-engine.mts
npm test
```

The five fixtures are in `tests/fixtures/decision-households.ts`. The
timestamp-independent household states, catalogue, budgets, units and fixture
prices are identical for old Main and this candidate. The benchmark JSON
includes the original measurements from the unmodified Main code and the
new candidate, three timed runs after one warm-up using Node v24.24.0, in this
isolated workspace. Currency values are synthetic evidence, not current
supermarket quotes. Allocation quantities remain separated by dimension:
mass (g), volume (ml), pieces, etc. A change in a known partial amount with
unknown price lines is not a change in complete household cost.

| Fixture | Suggested meals (old → new) | Distinct missing ingredient groups | Unknown planned price lines | Meals with complete nutrition estimate | Median Node compute |
| --- | ---: | ---: | ---: | ---: | ---: |
| Mixed pantry, 2 people | 18 → 18 | 40 → 35 | 37 → 32 | 15 → 16 | 1,327 → 613 ms |
| Budget-constrained family, 3 people | 18 → 18 | 38 → 36 | 34 → 31 | 9 → 9 | 1,113 → 525 ms |
| Empty household | 21 → 21 | 42 → 40 | 42 → 40 | 14 → 21 | 1,247 → 814 ms |
| Six-egg competition | 3 → 3 | 1 → 1 | 1 → 1 | 0 → 0 | <1 ms both |
| Explicit allergy review required | 0 → 0 | 2 → 2 | 2 → 2 | 0 → 0 | 30 → 7 ms |

All five preserve the stipulated saved cells, respect suggestion eligibility,
and allocate zero batches marked disallowed in the fixture. Six eggs remain
six reserved, zero available and one additional egg required for seven units
of total demand. The mixed pantry known purchase estimate is AUD 9 in both;
the budget fixture's **known partial** estimate rises AUD 21 → 35 while unknown
lines fall. This is not a cost saving or proof of affordability. Empty-household
known total is zero only because all required prices are unknown, not because
groceries are free. See [raw metrics](decision-engine-phase1-benchmark.json)
for cuisine/recipe variety, allocated stock by dimension and unknowns. A
different heuristic has tradeoffs; no universal improvement, nutrition
adequacy, waste-reduction percentage, savings figure or physical-phone
performance is asserted.

### Acceptance boundaries and next steps

- Added domain regressions for six-egg allocation, later exact-SKU priority,
  real whole-pack rounding across meals, price uncertainty, protected
  and stale drafts, purchases/serving changes and the deterministic
  work limit. Existing explicit intent, time, dietary, regional AU-local
  date, artwork, offline and account tests remain in place.
- Local browser tests use the built app and an isolated synthetic SQLite
  D1 adapter, not the owner database. GitHub branch CI remains the required
  release gate; local tests are not a production approval.
- No new data model, dependency, vendor, cloud configuration, account
  migration or paid feature; existing Firebase Spark public account and
  separate owner-only D1 workspaces remain isolated. No real-account
  cross-device or physical-device synchronization has been established
  by this phase.
- Equipment constraints and structured vegetarian/vegan preference models,
  adaptive replan/apply/undo, alternative baskets and scenario comparisons
  remain the subsequent explicitly staged work. Recipe labels and nutrition
  coverage are not allergy or dietary-safety certification. The full fixed
  requirement set should be re-tested when those phases are built.

Local candidate evidence: TypeScript and Vite production client build passed;
the existing Worker build passed. All 146 local domain units passed (including
7 new Phase 1 tests). The built app passed the focused Chromium acceptance
suites `weekly-planner`, `phase3-nutrition`, `today-meal-first`,
`smart-shopping`, `studio-planner`, `business`, and
`australian-purchase`. The 390/768/1440 CSS viewport planner flow opened the
new decision explanation, checked unknown data, protected locked meals
and dining-out intent, applied a reviewed draft, reloaded and retained
actual batches, purchase logs, manual shopping and the separate monthly
budget. Browser data was synthetic; external gallery requests were blocked
only by the existing approved-image fixture policy. Local screenshot
inspection is not actual device or signed-in production acceptance.
