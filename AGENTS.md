# SpoonHop engineering rules

## 29 December 2026 — Australia-only scope (latest owner decision)
- Owner withdrew global kitchen and mainland China/VPN compatibility requirements. Australia is the sole supported market; use AUD for new purchases, keep original historical currencies/countries and multilingual UI. The preceding global/China gates below are historical and superseded where inconsistent. Retain mobile-first, iPad/tablet and desktop, and existing business/account/offline functions.
- Expand generic grocery coverage against Coles/Woolworths public produce categories; maintain exact product/batch distinctions and support custom/manual entry. New reviewed food illustrations must be stored separately in authorised cloud object storage, not committed as binary assets. No paid services, unverified images or fabricated prices. See docs/australia-catalogue.md. Work in isolated catalogue branch based on latest UX development; no Main or production/private deployment until owner approval.


## 29 December 2026 — Product-level Living Kitchen UX reset (latest owner decision)
- Owner approved the isolated clickable review (commit 3e5b4e3) and authorised Phase 4 on `design/living-kitchen-ux-rebuild` only. The prototype and [audit](docs/living-kitchen-ux-rebuild-audit.md) supersede the older visual baseline where they differ. Keep existing Main, GitHub Pages and private kitchen untouched; no merge or formal release before separate approval.
- Use a shared workspace shell, mobile bottom navigation, tablet split view and desktop rail with five destinations. Keep actual user data, account, cloud and offline architecture, structured price provenance, and transaction rules unchanged. Withdraw duplicate UI entries and move optional appliance configuration to Settings.
- Acceptance requires functional operation through the built application and visual inspection on eight specified widths, tests with empty/long/missing art and Chinese/English. Physical iPhone/tablet and mainland network are distinct from emulation. The new review origin must use its own isolated data store; never copy private production data.
- **P0 Mainland China compatibility:** the end goal is normal mainland home broadband and mobile data, without VPN. Do not infer compatibility from overseas availability, DNS, a homepage response, code review, or emulated mobile browsers. Before a public release claiming compatibility, verify first load, independent auth and re-login, recovery, PWA installation, all five core pages, local OCR/barcode fallback, cross-device sync, data continuity and version updates on actual mainland connections. Record unverified controls explicitly.
- **Offline First, Mobile First:** mobile → tablet → desktop. After initialization core inventory, shopping, planned/actual meal use, receipt/manual spending and label-date management must not rely on an external food API. Use same-origin packaged assets, Service Worker/Cache API and opt-in encrypted IndexedDB offline snapshots; never use Local Storage for primary user data. Do not cache private API/auth responses in the Service Worker. Never expose an offline cloud copy without explicit unlock; account identity must be verified before uploading, and revision conflicts must pause without silent overwrite.
- **Free-tier Only:** no paid services, billing cards, upgrades, automatic metered overages, paid APIs, key rotation or mass scraping. Reuse Cloudflare/D1, local processing, Open Food Facts/Open Prices through bounded adapters. Fail gracefully with unknown/manual alternatives. No migration, purchase, account registration, public deployment or auth provider switch without owner's explicit approval.
- **Data-driven global architecture:** store genuine batch, original purchase amount/currency/date/country/spec/source, confirmed metadata, and reference price separately. Region/locale/currency are independent. Do not infer prices, food safety, package sizes, or preparation durations. Extensible category/tags/units/auth/data providers; preserve historical records and same-account isolation. No destructive testing with actual user data.
- **Release governance:** maintain one development PR and one owner-only preview; never merge Main/public without user approval and actual CI/commit parity, regression, access/audience and backup/recovery checks. Physical devices and mainland networks are distinct from emulation. No disabled tests to pass CI. Do not mix WanderWhiz identity; maintain approved SpoonHop palette and reviewed semi-realistic art, no default photography or unreviewed placeholders.

- **P0 permanent UI/UX governance — The Living Kitchen:** [docs/ui-ux-design-system.md](docs/ui-ux-design-system.md) is the sole active target-design authority (owner's three reference boards, nine phone surfaces, 26 Dec 2026, reaffirmed 27 Dec 2026). Previous Modern Culinary Studio v13 layouts (including subsequent security-only maintenance) remain the frozen visual baseline only; they are not a target. Milk white/warm neutral/cocoa foundation, restrained tomato red/porcelain blue; independent SpoonHop identity. Five primary navigation destinations only; Shopping List, Scan & Review, Food Details and Cooking Mode are task flows, not extra tabs. Spatial scenes use separate backgrounds, food assets and actual inventory-driven interaction, never a pre-stocked static mockup or fake data. Use reviewed mature semi-realistic illustrated assets; no default photography, low-quality substitutes, cartoon mascot or independent AI chat. Preserve the original business and data architecture; device locale, accessible thumb-friendly controls, reduced motion, offline and free-tier protections. The owner has selected the reference direction; complete interaction designs (including empty, failure, unknown price, offline, conflict and loading states) must be reviewed before any production UI implementation; then demonstrate actual phone-sized interactions and visual regression in the existing private preview. Never merge or publish before explicit release approval. Design gate passed 28 Dec 2026 05:24 AEDT (owner: 可以直接开发), including six reviewed state drafts; implement only in the existing development branch and owner-only preview, never Main/public without separate approval.

- **Living Kitchen pre-implementation planning:** before visual development, read [interaction specification](docs/living-kitchen-interaction-spec.md), [layered scene architecture](docs/living-kitchen-architecture.md), and [asset production plan](docs/visual-assets-pending.json). These explain proposed behavior, not shipped features; keep design review, verified business operations and release gates above in force. Do not generate artwork before free allowance recovery or register unreviewed files.

- **P0 security and privacy release gate:** follow [docs/security-release-gate.md](docs/security-release-gate.md). Verify trust boundaries, account-bound writes, offline privacy, safe input/import, dependency/secrets, and zero-cost protections with isolated evidence; no runtime/security configuration change to accounts, cloud data or deployment without appropriate owner confirmation. Keep unresolved detailed findings private.

- **Strict visual fidelity gate (28 Dec 2026, owner feedback):** V16 did not meet the approved nine-screen reference. Do not treat changing illustrations/colors, working business logic, or CI success as fulfillment. Use the original owner boards, 390 × 844 actual runtime captures with matching isolated test kitchen data, and additional small/large phone sizes. Compare every surface side-by-side to the original composition (header/nav, artwork, layout, typography, actions, information density and real interactions); explicitly report any gaps. Routine cloud state belongs in compact settings/backup access, but actual errors remain visible. Do not bundle the visual test fixture or example values into production. Update only the existing branch and private preview after regression checks; no Main/public without owner approval. The nine-screen visual review must be confirmed by the owner before marking the redesign complete.

## P0 unified visual acceptance — owner update, 28 Dec 2026 10:41 AEDT
The nine approved Living Kitchen reference screens remain the sole design basis. V17 was not visually accepted. V18 Today was deployed once privately and is not visual acceptance. Owner explicitly replaced the sequential sign-off gate with finishing all nine surfaces (including Fridge, Freezer and Pantry) before one unified review. Implement and test all surfaces in the existing development branch; do not merge Main or alter the public demonstration before the complete review and explicit release decision. Use actual account data paths, service workers enabled, normal/empty/missing-art/long-text/small-screen/offline/conflict/error states. Record source commit, content build fingerprint and deployed fingerprint separately. Compare original reference and actual 390×844 screenshots for all nine; disclose remaining visual and physical-device/owner-account limitations. Never clear user storage; version shell and artwork, preserve encrypted vault and cloud records. CI is not visual acceptance.

## Product scope audit and owner-approved remediation — 28 Dec 2026, 11:11 AEDT
SpoonHop — The Living Kitchen: Your kitchen. Your ingredients. Your world. The product loop is Purchase → Inventory → Recommendation → Cooking → Consumption → Shopping → Insights. Prioritize end-to-end correctness and a small, maintainable scope rather than API count or feature count. See [product scope and acceptance](docs/product-scope-acceptance.md). Owner approved the P0 fixes and simplification of information hierarchy, not publication. Use the current development PR only; keep the existing private preview, public demo and Main unchanged until unified acceptance and a separate release confirmation. Preserve data, existing authority/isolated account, free-tier rules, current technology stack and nine-surface Living Kitchen design; only subordinate Food Passport and consolidate overlapping decision/companion controls. No irreversible removals, new identity service, paid services, storage migration or independent AI assistant. After acceptance and explicit release approval, Feature Freeze permits only Bug, Security, Performance, Data Quality, local content/localization and necessary UX maintenance. Do not promise technically unverified mainland access or physical mobile support.

## Privacy, security and product transparency — defer implementation until core UI acceptance (28 Dec 2026)
Follow [docs/privacy-security-product-transparency.md](docs/privacy-security-product-transparency.md) for the owner-approved planned information architecture, truthful product disclosures, source/price/food safety provenance, permissions/data controls, localization, offline and regional limitations. Mobile Settings is the hub; no large mobile footer or additional primary navigation. Add only a concise desktop footer when desktop adaptation is approved. Do not interrupt the nine-screen visual acceptance, change runtime or deployed sites in the documentation-only phase, incur cost, or claim security/compliance/global access without verified evidence. Implement as one coordinated package only after core UI/UX acceptance; release still requires explicit approval.

## Mobile Design Freeze and Desktop Responsive Optimisation — 28 Dec 2026
Owner accepted the current mobile visual direction: preserve the exact five-tab mobile layout, header, brand, all approved illustrations and task interactions. The existing design at 390 × 844 is the baseline; compare actual captures before and after, not synthetic markup. Desktop changes must be breakpoint-scoped and use existing state/operations: spatial Today with task rail; Fridge/Freezer/Pantry with selected-batch side detail; editorial Cook; Plan linked shopping summary; Kitchen journal and actual insights; shopping list and summary; scan/confirmation; food detail and cooking. Desktop-only compact footer exposes the eight owner-requested information links, and mobile Settings contains full grouped disclosures; the privacy/terms copies are drafts for review, not legal certification. Verify 390, 768, 1024, 1280, 1440 and 1920px using actual running UI, document remaining gaps and physical-device limitations. No new dependencies, no paid services, no migration or data loss. Existing development branch and owner-only preview only; public/Main release remains separately approved.

## Device-aware UX
Preserve the approved mobile composition. Wide-screen kitchen management uses existing shared state and business functions, a seven-day meal overview, visible shopping linkage and manual/upload-first entry. Detect camera capability/permission and input modality independently of layout width; no automatic camera permission prompts; upload and manual entry always work. Stop live camera tracks on close/unmount. Keep all account/stock/ledger/offline contracts and five primary navigation destinations.

## Desktop Kitchen Studio phase gate — 28 Dec 2026, 20:16 AEDT
Owner accepted mobile and requested desktop-specific composition only. Baseline development 6589e1c / Main 2bf943c. Phase one: shared single-row desktop header, Today task workspace and Fridge/Freezer/Pantry directory + scene + selected-batch inspector. Use `useWorkspaceLayout` and genuine business operations; preserve the phone DOM, camera-first flow, data contracts and existing footer. The existing upright kitchen asset must retain its proportion; a horizontal scene is a later asset task, not a distortion. Do not redesign Cook, Plan, Kitchen or the four task flows until the owner reviews Today and Fridge. Compare actual running before/after 390×844 and 1280×800, 1440×900, 1920×1080; verify empty/missing art, long multilingual content, device fallbacks and actual inventory operations with isolated data. No Main merge or deployment until explicit owner approval.

## Desktop Kitchen Studio phase 2 and storage density — 28 Dec 2026, 20:41 AEDT
Owner approved Today/Fridge desktop direction and continuing all remaining desktop task surfaces; no release approval. All real storage zones (Fridge/Freezer/Pantry) must accept arbitrary supported inventory independent of visual grouping. Show genuine food-group and batch counts, explicit current shelf views and display positions; a denser desktop view fits up to four objects per broad shelf and two per physical drawer half. Additional views, directory and search must retain all groups and exact purchase batches, never represent a maximum number of groceries or an unmeasured litre capacity. Mobile design remains locked except this explicitly requested truthful storage-space indication. Direct desktop seven-day cells use the existing meal-change, add, cancel and procurement operations, not a second planner. Preserve actual camera/upload/manual, cooking, spending and sync behavior. Review actual captures and CI before separate release approval.

## Product polish — 28 Dec 2026, 20:55 AEDT
No full-width public-browser-only promotional banner on the five primary pages in either layout. The public build remains strictly browser-local and non-authenticated, with the truthful limits available through Settings/Product information/Privacy; private cloud security remains unchanged. Cookbook categories derive from the actual recipe region records, with broad and regional filters, translated labels, and four additional recipes on mobile/five on desktop initially; scrolling or Show more exposes all matches. Do not discard recipes, invent cuisine identity, or require images for eligibility. Desktop Kitchen header matches the other workspaces and empty journal must not displace the title or spending or display an oversized empty passport. Full integrated visual and business acceptance still precedes release.

## Optional personalised storage profile — 28 Dec 2026, 21:31 AEDT
Owner explicitly approved completing My Fridge Setup before one joint release. A user may skip setup, select a generic appliance type, enter optional brand/model and declared total or separate compartment litres/mL, and use an adjustable type/size-band layout suggestion. Keep pantry independent. The generic profile view is an illustration, not verified brand specifications, occupied/remaining litres, physical placement or a cap on inventory. Persist only validated optional profile in the existing Settings/State schema, with backward compatibility, account-scoped sync and export/import/offline parity. Never overwrite historical batches. Restore standard framing without deleting inventory. No external API, paid service, new asset or migration. Joint release only after full CI and public local-only smoke, without the public demo banner on any primary page/device.

## 30 December 2026 — SpoonHop 2.0 staged product upgrade (latest)
Follow [SpoonHop 2.0 product and acceptance plan](docs/spoonhop-2.0-product-plan.md) as the new staged product/business direction. Australia-only, AUD and English/Simplified Chinese. Reuse actual shared allocation, purchase, finance and sync mechanisms; no paid services. Work from a separate development branch and isolated owner-only acceptance preview, preserve Main, public Pages and existing private kitchen. Report actual phase evidence and limitations, and wait for owner approval before merge/release.

## 31 December 2026 — Household Food Optimisation (Phase 1)
Follow [decision-engine-phase1](docs/decision-engine-phase1.md). Start from the
latest stable Main and keep one isolated development branch/PR and an
owner-only review. Use the current domain allocation, compatible price
evidence, reviewed nutrition and recipe constraints as a shared deterministic
decision context, not a second database or AI service. Complete and report
Phase 1 before Adaptive Meal Intelligence, Smart Basket, Scenario Lab or
other later-phase UI and sync work. Do not claim unverified savings, food
safety, global optimization, physical-device or real cross-device results.
No Main/public deployment without explicit approval of the integrated stage.

## Household Food Optimisation — Phase 2
Follow [Adaptive Meal Intelligence](docs/decision-engine-phase2.md). The
released Phase 1 decision engine remains the only planning foundation. Review
current state before changing unlocked existing meals; explicitly opt in before
filling unplanned cells. Preserve locks, completed meals, dining-out/skipped
intent, real stock, spending and manual shopping. Never apply a stale comparison;
undo only the exact still-current action. Keep Phase 2 in a separate review PR
and owner-only preview; wait for explicit release approval before Main or Pages.

## Household Food Optimisation — Phase 3
Follow [Smart Basket](docs/decision-engine-phase3.md). Compare three genuine
shared-engine objectives with identical planned dates and portions. Optional
confirmed local pack observations require provenance, region, expiry and
explicit opt-in; never treat them as actual spending or live retailer data.
Distinguish unknown prices and complete comparable forecasts. Preserve real
stock, logs, locks, meals and manual shopping; apply only a reviewed current
menu and guard undo. Independent PR/review only; no release without approval.

## Household Food Optimisation — Phase 4
Follow [Food Scenario Lab](docs/decision-engine-phase4.md). Six household
scenarios share the existing bounded decision context, reservation ledger,
finance and eligibility; independent current-state preview, explicit apply
and exact-state undo only. Household portion changes are not a global profile
edit. Weekly budget is changed only with explicit save option. Protect locks,
completed/past meals, other intent, actual stock/ledger and manual shopping.
No comparable savings across different coverage or unknown grocery prices.
Plan has internal My Week / Explore Alternatives / Smart Basket workspaces,
not new global navigation. Independent owner-only review before release.

## Household Food Optimisation — Phase 5
Follow [integrated experience](docs/decision-engine-phase5.md). Plan's three
internal workspaces share navigation and selected dates; Today and help
link directly to these existing tools. No new global navigation, solver,
database, paid provider or hidden stock/payment mutation. Keep public
verified-account opt-in and CAS boundaries separate from private D1;
synthetic browser and emulator evidence are not physical-device sync.

## Editorial Living Kitchen review gate
Follow [design review](docs/editorial-design-review.md). This is a distinct
five-surface design gate. Owner approved Today/Plan on 1 Jan 2027 and authorized
Fridge/Cook/Kitchen extension; formal release still requires separate owner
confirmation. Approved layouts and all business/account/safety flows are protected. Review-only sample is
explicit, memory-only and disabled in normal and public builds.

## Independent brand and motion review (1 Jan 2027)
Preserve all existing functions, data and engines. Editorial Living Kitchen is
independent of WanderWhiz in composition, navigation, footer, task sheets and
interaction language. Use original kitchen marks, reviewed food art, warm
magazine spreads, accessible finite optional motion and reduced-motion fallback.
The latest owner instruction supersedes prior V17 release approval; only the
independent design branch and owner review may be updated until explicit new
release approval.

## V19 spatial design review gate
The owner withdrew V18 approval. The procedural WebGL room is presentation and
navigation only; existing stock/meal/finance engines and user confirmations
remain unchanged. Never warp a complete dish into a second bowl. No new paid
service, asset library, persistence, public deployment, or Main publication until
separate owner approval of the new actual review.

## Selected B immersive home review gate (1 Jan 2027)
The owner selected B full-panorama, independently designed phone close-up swipe,
and finite cat/three-bird motion. Keep the original meal and stock flows.
Private-only illustration package, no new binary in GitHub or public hosting
until verified zero-cost, non-destructive immutable gallery access and release
 approval. Distinguish real perspective image layers from volumetric 3D. The
existing production project and earlier real data are untouched.
