# SpoonHop

**SpoonHop — Intelligent Meal Planning & Household Food Optimisation.** Eat well. Spend wisely. Waste less. The Living Kitchen is a mobile-first PWA for Australian households, with a shared food, meal, shopping and budget workflow. Use a phone during shopping and meals, an iPad as a kitchen companion, or a computer to plan a week and review spending.

## Run locally
Node 22+ (CI uses its pinned Node version). Run `npm ci`, `npm test`, `npm run build`. For development, run `npm run dev`. Build automatically prepares OCR files from pinned npm dependencies. No paid API key or account required.

## Current market: Australia
SpoonHop is focused on Australian kitchens (AUD for new purchases; historical currencies remain unchanged). The generic Australian grocery catalogue is independent of retailer SKU/price feeds: [scope and artwork status](docs/australia-catalogue.md). Phone-first, tablet and desktop remain supported; English and Simplified Chinese remain selectable.

## Product workflow
- Five primary views: Today, Fridge, Cook, Plan, Kitchen. Plan contains My Week, Explore Alternatives and Smart Basket; each has its own focused workspace. Today offers lightweight review of remaining meals when recorded stock or needs warrant it.
- The shared deterministic Decision Engine uses actual compatible stock, date and meal eligibility, portions, household preferences, historical AUD prices (whole packs when known), budget and available reviewed nutrition data. Weekly and adaptive previews keep user-locked/completed meals and never deduct stock. Only explicit confirmation updates meals, derived shopping needs or actual food use.
- Smart Basket compares Balanced, Budget and Pantry alternatives at the same meal scope and portions. Food Scenario Lab explores budget, cuisine, household, schedule, pantry and balanced-eating changes independently. Price gaps are unknown; costs are estimates, not receipts. Review before applying; guarded undo refuses stale data.
- Australian catalogue: 401 generic foods and 150 built-in recipes with reviewed semi-realistic illustrations mapped through bundled assets and an independent verified static gallery. International cuisines remain. English and Simplified Chinese are the main content languages; extra language options have partial coverage and English fallback.
- Grocery entry: manual, batch, device-local receipt OCR and barcode/photo assistance when available. Mobile capture and desktop upload/manual workflows share the same records. Shopping lists, purchase history, weekly and monthly budget, food waste and nutrition summaries distinguish real payments from planning estimates. No paid AI, retailer scraping or unsupported live quote guarantees.
- Public website: guest records stay in the browser. When the approved public Firebase Spark account build is enabled, registered and email-verified users may explicitly activate or import a single account-bound Firestore kitchen. The separate private Sites/Worker/D1 kitchen remains isolated; no dual writing or automatic migration.

## Security and privacy
No analytics or third-party trackers. Food photos and OCR images processed in the browser. The optional barcode lookup sends only a barcode to Open Food Facts; no secret is embedded. Guest records are stored by browser origin; verified public accounts can explicitly activate account-bound cloud sync. Private owner-only data uses its separate authenticated D1 path. No automatic guest-to-cloud upload. Export/import is explicit; backup is personal data. No secrets, receipts, real private data or generated dependencies in Git. ASVS coverage and real-device sync are not verified. Use-by expired ingredients excluded; confirm actual label and storage, and check allergens yourself.

## Sources and licences
Open Food Facts: https://world.openfoodfacts.org (ODbL data; attribution and compatible reuse required). Product availability varies. Tesseract.js and language data provide local OCR; dependencies retain their respective licenses. Typography uses the device system sans-serif stack, with native CJK fallback. Recipes are original concise starter instructions. All example prices are sample data only.

## Deployment
The approved public GitHub Pages build is static and enables the existing verified-email Firebase Auth + Firestore Spark adapter using public web configuration only. Without that configuration, the public build remains guest-only. The source-deployed owner-only private review uses its existing Cloudflare Worker/D1 and platform-authenticated identity, not a client-provided user ID. See [public account & sync architecture](docs/public-account-sync.md). Browser fixtures use synthetic users, local SQLite/CAS and isolated Firestore rules; no real personal data or paid services.

## Visual assets
The current visual surfaces use approved original semi-realistic food illustrations, not a live retailer photo feed. The activated [hosted gallery verification](docs/hosted-gallery-release.md) records 369 independent food cutouts and 142 dish assets, plus the original 32 bundled foods and eight dishes: 401/401 and 150/150 mapped. Historical local image/source credits remain in [photo credits](public/photo-credits.html). Line icons: Lucide (ISC). Unavailable images fall back to labelled controls, never an unrelated dish.

## On-device recognition
TensorFlow.js COCO-SSD lite MobileNet v2: [upstream Apache-2.0 project](https://github.com/tensorflow/tfjs-models/tree/master/coco-ssd). Immutable model files are downloaded at build time from the official tfjs-models public model storage and SHA-256 checked in scripts/prepare-vision.mjs. The browser retrieves them from the app only when requested. Detection is limited to supported fruits/vegetables and a few common dishes; quantities are suggestions. No image uploads.

## Product maturity iteration

See [Decision Engine](docs/decision-engine-phase1.md), [Adaptive Meal Intelligence](docs/decision-engine-phase2.md), [Smart Basket](docs/decision-engine-phase3.md), [Food Scenario Lab](docs/decision-engine-phase4.md) and [functional stabilisation and acceptance](docs/product-maturity-acceptance.md) for the business rules, architecture, free-resource limits, verification evidence and remaining gaps. The private preview continues to use the existing Cloudflare-hosted Site and D1 database.

The main browser acceptance harness runs against a **disposable local SQLite database with synthetic users** and the same built Worker, not a production account. Install Chromium for the test runner only. Then run:

```sh
npm ci
npm test
npm run build
node scripts/build-worker.mjs
npx playwright install chromium
npm run test:browser
```

The receipt tests use synthetic paper fixtures and device-local OCR. They do not validate a physical camera, every real grocery receipt format, or actual cross-device cloud writes. Actual email delivery, physical phone/iPad/desktop account sync and hardware capture still need owner acceptance; synthetic tests are not a claim of live device verification.

## Mobile/offline release policy (Australia)
See [project engineering rules](AGENTS.md) and [household data/price architecture](docs/household-food-architecture.md). The former mainland China/global release objective has been withdrawn by the owner. Optional trusted-device offline copies are passphrase-encrypted and account/revision-bound; the cloud remains primary. No passwords or private kitchen API responses in static caches. Public release still requires product, security, device and data regression acceptance.

**Design source of truth:** [UI/UX Design System](docs/ui-ux-design-system.md). Historical design proposals are superseded for visual implementation.

### Immersive Living Kitchen release

The owner-reviewed 3D desktop/tablet kitchen uses the existing inventory and meal workflows. Its public release is gated on the verified immutable free gallery manifest and explicit `VITE_IMMERSIVE_PUBLIC=1` build setting; Classic View and phone remain usable with no 3D resources. See [production release gate](docs/immersive-production-release.md). The current manifest is staged pending verification; do not describe the 3D release as live until formal deployment and public checks succeed.
