# SpoonHop — product scope and release acceptance

**The Living Kitchen — Your kitchen. Your ingredients. Your world.**

Owner's strategy and P0 remediation approval (28 Dec 2026). Keep the five navigation destinations and four tasks; use the existing React/TypeScript/Vite, PWA, Worker/D1, local OCR and structured recipes. No new services, billing, authentication migration or storage migration. The audit baseline is `4a2cbe7ab1fb9acc66111a29bc2200beb2d0e8be` (CI `52191308520`, build `8686cbe36a02ee38`), not a released version. Existing private V18 remains unchanged pending review.

## Scope

- **Core:** manual purchase/receipts, actual batch inventory, label dates, explicit exact-product vs generic ingredient demand, deterministic quantity allocation/recommendations, plan/automatic shopping, verified use/consumption and known costs, waste, finance, secure offline/sync/backup. Expired Use-by items excluded; unknown prices, weights and preparation durations remain unknown.
- **Supporting:** OCR, locally decoded barcodes/confirmation, storage/search/list, servings, favorites, preference filters, substitutions, timers, historical prices and backups. All core controls use one domain state and real actions.
- **Optional:** external product/price lookup, photos/limited device recognition, passport/cuisine explorations and explainable Spoon suggestions. Retain data and existing capability, reduce repeated UI and put each result in context. Shopping is a task accessed from Today/Plan, not a sixth tab. Kitchen emphasizes real costs, consumption, waste and cooking history; the existing illustrated passport remains accessible, secondary, without fake stamps.
- **Deferred:** gradual quality-led recipe expansion (150–250 eventual target), further language/alias/standard food ID support and oz/lb, independently accessible credentials and global access feasibility. No new mandatory AI, real-time FX, weather, scraping, social, delivery, professional nutrition or heavy animation stack. Do not delete historic data or force a schema/identity migration. Deprecate duplicate presentation only when functional equivalents are established.

## P0 actual audit regressions (verify new evidence before marking fixed)

- One deterministic allocation result for availability, procurement, cost and consumption, including overlapping exact-product and generic demand and multiple batches; no implicit package/weight guessing.
- Correct stock valuation when quantity is recalibrated after real consumption, preserving immutable purchase and consumption history and unknown-value semantics. Distinct non-GTIN specifications, compatible legacy identity and GTIN switching in meal replacement.
- Unknown package time cannot appear as a verified time or qualify for time-limited recommendation; eligibility and sort decisions must not depend on art presence. Local recommendations explain actual stock/urgency/time/known cost rather than fabricated data.
- Country, language and currency remain independent after initial device suggestion; country change may clear a stale city, not set the currency or rewrite logs. Explicit currency change does not rewrite recorded amount, date or original currency. Never invent FX.

## Maintenance and acceptance sequence

1. P0 data correctness and narrow hierarchy simplification on the existing development branch. Add regression cases that historically failed, and keep all existing checks (update expectations only where the owner changed a requirement). No user-data or production writes in tests.
2. P1 quality backlog is separate unless explicitly approved: cross-field import checks, retention/capacity, local resource budgets/optional recognition bounds, local vocabulary and pricing comparability; prioritize verified defects and reuse existing data. Keep physical device and mainland auth/PWA/sync blockers explicit. Do not silently change infrastructure.
3. Full CI plus actual purchase → inventory → recipe → cook confirmation → use/cost → shopping → insight interactions, reload and conflict protection with isolated accounts. Verify unknown price, repeated/partial purchases, exact SKU vs generic, multi-batch/same-name specifications, missing art, offline and failed optional API, language/currency independence and small/large viewport. Runtime screenshots must be from the exact candidate build, not a design or old preview; test fixtures remain test-only.
4. Validate real iPhone Safari/Android/PWA, ordinary mainland broadband/mobile access (first load, sign-in, recovery, updates, same-account data, manual fallback and synchronization); mark genuinely unavailable evidence not verified. No claims of worldwide access from region list or emulator. Record actual GitHub commit, build ID, CI and deployment source/artifacts, authorized audience and rollback.
5. Present unified evidence and remaining issues; only owner's explicit release approval permits Main/public update. After acceptance, enter Feature Freeze; only defects, security, performance, reliable content/data/localization and necessary non-disruptive UX. Keep one maintenance branch and one preview.

## Deferred owner-approved privacy and transparency package (28 Dec 2026)
After the nine core Living Kitchen surfaces receive owner visual acceptance, implement the coordinated [Privacy, Security & Product Transparency specification](privacy-security-product-transparency.md). This is a planned second-stage work package, not a shipped feature or release claim. Keep five tabs, use mobile Settings and a small desktop-only footer when desktop adaptation is approved; preserve existing data, offline-first architecture and free-only operation. Every public data/security/food/price/region statement must have deployment-specific evidence; unknown claims and unverified mainland/physical-device access must remain explicit. Do not interrupt the core UI review, introduce paid services, modify production auth/data or merge/deploy for this documentation change.
