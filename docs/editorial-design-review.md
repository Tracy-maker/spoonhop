# Editorial Living Kitchen — design gate (five surfaces)

**Base:** Main 405ab8e2231a0f7c8453cb5aa2f9815882bdf6da. Independent review,
not a release. The Haven video could not be directly inspected; the owner
described a mature warm food-and-living editorial magazine. This candidate
interprets that direction without importing another product's visual system.

## Design language

| Role | Token |
| --- | --- |
| Warm porcelain canvas | #f9f5ec |
| Paper | #fffdf6 |
| Terracotta primary / changed state | #a34330 |
| Cocoa main text | #30271f |
| Natural leaf green / confirmed or contextual | #4b6248 |
| Honey details / budget rule | #d5a753 |
| Warm wheat neutral | #f0e5cf |
| Quiet rule | #d9cbb7 |

No new font provider, CDN, AI, generated images, paid service or database.
Georgia/Songti serif for display and food names, system UI for controls,
readable metadata, prominent real illustrations, square editorial crops,
thin dividers, asymmetrical compositions, calm whitespace. The existing
wordmark and navigation destinations remain. Focus styles, reduced motion,
mobile safe areas, explicit active/disabled/labeled controls remain.

## Composition / data
Today prioritises the actual or suggested breakfast/lunch/dinner and an
in-context weekly planning story, not a generic hero image. Empty inventory
uses the existing eligible meal ideas and missing ingredient explanation.
A missing exact dish image has text fallback; ingredient art is labeled, not
misrepresented as a completed dish. Discovery, cuisines, budget, grocery
capture/list and kitchen shortcuts remain. Desktop has horizontal top nav;
iPad has an asymmetric two-column menu spread; mobile vertically leads with
one real dish visual. All three dimensions are separately visual-checked.

Plan: clear saved week, Build My Own and Create My Week always reachable;
mobile day menu; iPad selected three-day spread plus day details; desktop
seven days and an Actual Spending/known planned groceries ledger with
shopping preview. The old global five nav items stay intact. Explore
Alternatives (six scenarios), Adaptive and Smart Basket still use existing
engines, review/keep/apply/undo, protection and constraints; adaptive entry
is progressive below the ordinary menu, or directly opened from Today.
Replacement dialog uses real old/new recipe, date, slot and servings and
shared missing-for-week/weekly budget results before/after. Cross-week moves
show both week forecasts. Actual purchased stock/expense history and manual
shopping entries stay unchanged; unknown costs remain unknown, not savings.
No automatic writes. The owner approved this Today and Plan direction on 1 Jan 2027; the next review extends the same design language to the other three surfaces without replacing approved Today/Plan layouts.

## Disposable interactive review
A **review build only**, with VITE_EDITORIAL_REVIEW=1 and no public Firebase
config, supports ?editorial-sample=1. The same real App, planners and
actions mount a synthetic 21-meal Melbourne household in memory. The
sample is clearly labeled, edits reset on refresh, no D1/Firebase/account
request, no IndexedDB or real records. Normal review path uses the existing
private kitchen identity/data path. Normal/public builds ignore the query.
The flag has a distinct build fingerprint; not a public feature. The
synthetic fixture and acceptance screenshots use the same sample generator.

## Verification
Tests use isolated in-memory Worker/API synthetic fixture and real browser
interactions at 390/768/1024/1440. Actual meal replacement, before/after
comparison, explicit confirm, unchanged batch/purchase/manual list, and
preview-only alternatives/basket, no writes until confirmed. Empty guest
has all suggested meals and adding is never automatic. Review-only sample
editing and reload isolation separately tested without cloud calls.
Artwork registry unchanged (401 foods / 150 recipe mappings); bounded HTTPS
retrieval of five exact approved dish files validated byte count, SHA-256 and
WebP. Screenshots optionally decode those verified original bytes as a
test-only network fixture, not altered/generated art; fallback verified
when gallery is blocked. No claim about physical device internet or account
sync. Physical iPhone/iPad and hosted account email/cross-device confirmation
remain outstanding. Formal CI is not a substitute for owner visual approval.

## V17 — full Living Kitchen review
Fridge retains actual per-zone stock and shelves, category and search, alternate
list, direct quantity/opening/storage/date actions, shared batch data, phone
scan and desktop upload/manual entry. Cook leads with an actual dish, retains
filtering, favorites and ingredient/cost details, and adds directly to Plan.
The Kitchen journal leads with known AUD spend, incomplete price disclosure,
actual completed meals and waste, diary, passport and account/sync access.
The desktop footer groups existing genuine product/help/trust/nutrition content;
mobile keeps Help in settings and the fixed functional dock.
The disposable fixture now has 21 batches across the three distinct zones,
21 planned meals, 3 recorded completed dishes and one waste record; no real
account data. All five surfaces keep the same navigation. Four-width browser
review checks actual mutations, no unintended accounting changes, responsive
layout and direct Help. The old exact palette assertion is updated for the
approved porcelain and terracotta; no business assertions are removed.
All five surfaces await a separate owner review before formal release.

## V18 — original household editorial identity and motion gate
The owner supplied the actual 26.867-second Haven reference video (682×512,
30fps), reviewed as nine timed frames: large photographic typography, handwritten
notes and line art, alternating warm paper and terracotta story spreads,
horizontal food rhythm, natural footer. SpoonHop interprets these compositional
ideas with its own brand, existing exact semi-realistic illustrated art and
original vector spoon/sprig/kitchen chapter marks. No reference artwork or video
ships with the product.

The desktop masthead is the household edition with a centred publisher mark,
five chapter index and real utilities. The handheld dock uses original kitchen
line drawings. A linen colophon arranges the existing real information links
in a two-by-two reading index rather than a full-width corporate footer. Plan
uses three household chapters, a weekly table, the real shopping ledger, and a
life-change question alongside the actual existing scenario inputs. The basket
reads as a grocery ledger rather than three travel-comparison cards. Task
sheets share notebook headings; region and meal preferences have visible
semantic groups; account sign-in, purchase, food/recipe, budget, Help and sync
retain real functions and protections.

Motion is an enhancement only: one-time intersection reveals (content starts
visible), short masking and drawn paths, tiny desktop-supported view-timeline
ornament offset, selection/zone and real confirmation feedback, and native
shared dish illustration View Transition where supported (ordinary immediate
open otherwise). Reduced motion disables animations and skips JS transitions;
no video player, infinite decorative loop, new library, external motion source,
or forced scrolling. Existing explicit result-focused scrolling remains.

All business logic, source artwork registries, storage, prices, nutrition,
account/sync, private/public data separation and deployment rules remain intact.
The actual V18 demo sample is separately isolated and private. Formal release
requires a new owner decision.

## V19 — spatial household edition (new owner review, not formal release)
The owner withdrew V18 release approval and rejected the projected-bowl concept.
The room itself is the central visual and spatial interaction: an original
native WebGL kitchen cross-section with procedural rounded geometry, shelves,
wooden counter, cabinets, table, an open cookbook, window and pendant lights.
The view can orbit by horizontal dragging or switch to table/fridge/pantry.
Door geometry hinges and opens only on the corresponding view; the selected
storage preview uses existing exact approved artwork for recorded positive-stock
batches, with a bounded preview and recorded counts. The direct workspace
button goes to the existing real storage view. Table goes to the real menu;
existing meal illustrations are upright and never warped into a second bowl.
The room writes no inventory, menu, prices, data or account state. There is no
new engine, external 3D/model asset, fee, persistent render loop or API. Camera
animation renders only until settled, then stops; reduced motion snaps to the
selected view. Unsupported WebGL or lost context uses the existing kitchen
illustration and ordinary accessible controls. This is procedural geometry,
not photorealistic models of individual foods; food artwork remains 2D.

The print-inspired Today edition uses oversized masked typography and a rust
weekly chapter. Fridge storage zones have distinct paper/millwork spreads;
Cook leads with actual recipes and original dish art; Plan uses a weekly
notebook with existing calendar, scenarios and basket; Kitchen keeps real
spending, diary and food insights in a journal; the closing footer retains
all genuine links. All prior business/account/safety and artwork references
are preserved. Visual review is based on actual browser screenshots and
recordings from synthetic households, not hardware or user data. User visual
approval remains required before any Main/Pages publication.

The final art-direction pass uses a bounded native RGBA depth shadow map with
soft 3×3 sampling and cached light projection (recomputed only for changing
hinges/textures), warm ambient bounce, original plant/cushion details, and
lighter distinct 3D-viewpoint accessible pins. The framebuffer is optional;
lighting still works without it. No imported models or image-generation calls.

## Selected B — immersive Living Kitchen (owner direction, not production)
Rita selected the full-width immersive B arrangement, with a real-looking
original warm Australian kitchen illustration rather than the rejected low-poly
room or literal cookbook. Desktop and iPad share the full scene and ordinary
menu; phone uses genuine native horizontal touch swipe of separate table,
fridge and pantry close-ups, with direct existing navigation and meal choices.
The camera uses separate CSS perspective layers and bounded pointer/touch/scroll
translation. It is an illustration-based 2.5D experience, not a volumetric 3D
model. A sleeping orange cat and three distinct birds are independent transparent
layers: sulphur-crested cockatoo, spotted dove, and an Australian noisy miner
(the selected yellow-legged bird). They stay on the rug/exterior sill, not in
food preparation areas. Their finite gentle breathing, ear/perch and hop
movements can be replayed; reduced motion leaves them static. The original
background was cleaned of its two embedded animals to avoid duplicates.
The assets are not inventory and never represent fictitious groceries.

The daily supportive sentence uses 48 original six-language lines keyed by the
existing household Australian civil date and does not call AI, network or alter
meal/inventory data. The same date is stable through refresh; consecutive dates
are distinct, including Australian local midnight.

**Artwork delivery gate:** the existing Firebase Hosting Spark gallery previously
held 511 immutable remote illustrations and the food/recipe registry remains
unchanged. No safe credentialled non-destructive append capability was verified
for the new scene and four layers. They are therefore private review artifacts
only, packaged locally for the owner-only Site. No new binary enters GitHub;
no R2, payment, billing, account, database, Hosting config or public gallery
changes have been made. Public source uses the already-approved bundled kitchen
illustration and direct controls, not missing/assumed scene URLs. Formal release
of the new visual requires verified zero-cost immutable asset hosting and a new
owner approval. Actual desktop/tablet/phone browser and synthetic household
verification does not establish physical device or live account sync.

### Distinctive startup opening (January 2027)
The initial HTML now contains the same original morning-window vector, wordmark and honest status used by the real account/kitchen opening boundary. The vector and scoped startup CSS are inline (<8 KB combined) and request no image, font, 3D, network or new service. CSS sunlight/dot motion is finite, and reduced-motion disables it. There is no fake percentage or minimum display delay; the actual account/storage readiness removes it, and the current unavailable/offline recovery UI remains unchanged. The fixed supportive line is translated for the six supported core interface languages once language selection is available; pre-JavaScript HTML uses English as a fallback. The local built-app Playwright test holds the actual script and kitchen GET separately before release, captures 390/768/1440, checks existing 503 recovery and zero scene requests while opening; the existing installed-shell offline reopen test remains in place.
