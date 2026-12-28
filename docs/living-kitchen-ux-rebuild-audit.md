# SpoonHop — Your Living Kitchen · Phase 1 audit & Phase 2 design review

Baseline: GitHub main `68d36490399038f51691b9da85d0530d5546ed8b`; same source tree as the latest development branch `af89ebde858b8c59dc844c69038cbb62b494ac14`. Separate branch: `design/living-kitchen-ux-rebuild`. Production Main, Pages, private V22 are unchanged. No feature development or production implementation before Rita's approval.

## What the audit actually found

- React 18, TypeScript, Vite, 50 bundled recipes, reviewed WebP art (~4.1 MiB art; OCR/model files separate). UI currently spans 13 design CSS files (2,214 lines) plus a very large, densely written stateful `main.tsx`. The same component tree combines modals, breakpoint-specific overrides, desktop workspaces and mobile views. The problem is information architecture, not merely tokens. Existing CSS is left untouched by this prototype.
- `model.ts`: Batch, Need, Recipe, Meal, Shop, Log, Settings, State; exact SKU vs generic ingredient and compatible-unit matching use allocateInventory. Unknown prices are null, original purchase currencies never combined. `business.ts` defines purchaseGroceries, reconcileShopping, putMeal, updateBatch, adjustBatch, finishMeal, estimateShoppingItem. Preserve these pure functions and state schema, including duplicate protection and cost allocation.
- `useKitchen.ts`, `sync.ts`, `offlineVault.ts`, `worker/index.ts`, D1 and account scoping: cloud revision conflict, explicit offline unlock and encrypted copy, no API caching. Preserve entirely. Do not replace authentication or storage; this independent review uses sample local browser state, never private records.
- `publicLookup.ts`, `receipt.ts`, `vision.ts`, `DeviceCapture.tsx`, `GroceryReview.tsx`: existing provider/cache/timeouts, local barcode/receipt/photo paths, user confirmation, manual fallback. Keep adapters and capture lifecycle. Prototype demonstrates entry/confirmation layout only; recognition, camera permissions and actual provider calls remain deliberately disconnected in the prototype. Phase 4 reuse the existing adapters, not simulate success.
- `recommend.ts`, `companion.ts`, `recommendationPolicy.ts`, `food.ts`: shared stock/fresh/world recommendation and confirmed package quick meals. Keep actual recipe times, allergens/preferences, no invented timers. `finance.ts`, `KitchenReport.tsx`, `KitchenStory.tsx`: actual purchase/waste/cook history and currency totals. `mealChanges.ts` preserves planned/completed boundaries; `fridgeProfile.ts` adjustable declared capacity, not measured volume or manufacturer geometry. `visualAssets.ts` exact reviewed asset registry; no wrong dish substitution.

## Proposed information architecture (approval required)

| Surface | Retain | Reorganise / move |
|---|---|---|
| Today | inventory recommendations, urgent items, fast intake, shopping and plan | single spatial hero with actual hotspots and one recommendation; tasks adjacent, no repeated top status cards |
| Fridge | all storage zones, full batches, exact quantity, date/price, manual/list | interactive shelf navigation + directory + inspector, responsive bottom sheet; storage profile in Settings; no real inventory capacity limit |
| Cook | packaged foods, recipe search/cuisines/preferences, favourites, recipe details | four intent tabs, secondary filters, one lead recipe, missing art uses text-only layout; full-screen focused cooking |
| Plan | date/slot/servings and stock-aware demand; completion history | mobile daily commitments; tablet linked day + shopping panel; desktop seven-day/three-slot calendar with drag and keyboard/button movement, no duplicate daily agenda |
| Shopping | manual and derived needs, actual receipts/history/reference, unknown prices | explicit purchase confirmation and linked intake, checkbox is selection only, actual payment separate from reference cost; mobile shopping flow, desktop summary |
| Grocery confirmation | camera/receipt/photo/barcode/manual and all metadata | short required name/amount/unit/storage plus optional actual price; advanced fields expand; device-specific capture in Phase 4 |
| Food details | use, quantity, open, move, restock, waste, recipe link | single quick task inspector; date, batch and price details progressively revealed |
| Cooking mode | steps, timers, read aloud, actual amounts, history | task-focused full-screen step; explicit manual timers where no known recipe timing; no deductions until review |
| Kitchen | memories, passport, favorites, spending/waste/price/monthly report | journal and truthful empty states; spending/real history prioritized, passport secondary |
| Settings | language, region, currency, policy, backup, sync, offline, profile | low-frequency controls grouped; no additional navigation or mobile footer |

## Design system
Paper #FAF6EE, warm wood #F4EADD, ink #36251F, action #A82F29, porcelain #315D8B. Georgia/compatible serif headings, system sans for data and controls. 44px minimum target, clear focus, reduced motion, single design stylesheet with layout breakpoints, standard status/notification, inputs, buttons and sheets. Reviewed original art only. Desktop uses a left rail, task regions and wider grid; tablet two-column workspace; phone five-tab bottom bar and quick sheets. Missing art appears as a compact text-led row and never as another food. No new dependency, data schema, AI or service.

## Prototype boundary
Isolated sample records are intentionally seeded for review; mutations call the existing core business functions. Prototype uses browser-local sample storage ONLY and never contacts private kitchen services. Sample receipts are marked Sample shop. Actual OCR/barcode lookup/photo recognition, account/cloud/secure offline vault, all locales and complete parity with every advanced feature are **not** acceptance claims for this prototype; they are Phase 4 integration/Phase 5 acceptance requirements, and existing implementation remains intact. Test the three flows before approving design. Do not merge the branch or deploy to existing URLs. No backend or paid API is introduced.

## Phase 4/5 gates
After explicit design approval only: migrate UI in limited per-surface slices; extract App action/controller hooks without duplicating domain functions or data, preserve production data and service worker/cache schema, add responsive view components and tests. Audit all existing advanced operations and EN/ZH keys. Run 320/390/430/768/1024/1280/1440/1920, Chromium/WebKit, keyboard and reduced motion, missing assets, empty/large stock, real core flow integration and isolated account/cloud/backup/restore/offline, physical mobile/tablet + Mainland no-VPN evidence separately. Provide screenshots and prototype-to-implementation comparison. Owner approval before Main or existing production publication.
