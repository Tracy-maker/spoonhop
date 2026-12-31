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
