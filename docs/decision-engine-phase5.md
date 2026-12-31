# Living Kitchen decision experience — Phase 5

Base: Phase 4 Main 02ffaf47e9f909b24c1207d40ec01be25ef08116. This is the
final integration stage; no production configuration or publication is part
of this change.

## Household flow
Today offers a contextual review only when editable remaining meals exist
and the existing adaptive signals warrant a review. My Week, Explore
Alternatives and Smart Basket are one navigable Plan workspace, retaining
the chosen date. The basket keeps a separate quick link to the actual
shopping list; the desktop comparison uses the available working width.
Preview, Keep original, Apply and Undo remain explicit; switching workspaces
does not store a proposed plan. Actual batches, purchase/history/expense
records, locked/completed meals and manual shopping remain protected.

Use Help Centre → Product → Household decisions to learn each tool in
three plain-language steps, and open that tool directly. Desktop has the
same product link in the existing four-part footer. Existing help, legal,
food safety, nutrition and price information remains; none of these
tools claims treatment, allergen guarantees or an unverified saving.

## Account and recovery boundaries
See [public account sync](public-account-sync.md). Existing authorised
public Firebase Spark Auth and Firestore are one opt-in backend; private
Sites D1 remains a separate owner-only workspace. No new provider,
database, credentials, billing change or private records accessed.
Rules require verified owner UID, exact snapshot shape, monotonic CAS
revision and server time; deny list, direct delete and other paths.
App enforces 600 KB payload and schema; no durable Firestore private
cache. The explicit encrypted vault and export recovery are retained.
The state is not silently mixed with a guest's IndexedDB.

Physical-device acceptance checklist:
1. On public SpoonHop, Settings → Backup & sync, create or sign in to
   the user's own account, verify the email link and confirm the email.
2. Export a backup first if there are existing records. Select Enable
   cloud sync for a new empty account or explicitly Import previous
   device kitchen into cloud to move existing guest records. Do not
   import just to test sign-in.
3. Observe Cloud kitchen · synced and Last cloud confirmation; on a
   second device use the same verified email, check the same household
   and meal plan. With permission, make one reversible test edit and
   inspect the other device after refresh; undo the test change.
4. On pending or conflict, export the current copy before deciding
   which revision to keep; never overwrite automatically. For durable
   offline account access, enable the existing encrypted vault first.
   Guest records continue on the current device without upload.

Synthetic Firebase Auth HTTP and disposable UID-bound CAS browser
fixtures exercise guest scenario apply while offline, local persistence,
reconnect/reopen, explicit import, three independent mobile/tablet/desktop
profiles, registration/verification/reset and account separation.
Existing emulator rules check actual Firebase rule evaluation using
synthetic accounts, including stale revisions and isolation. PWA acceptance
also checks installability errors, offline shell and stale asset rejection.
These are not physical hardware, real email delivery, hosted project
configuration or live multi-device sync evidence. The private Worker
identity fails closed on network error; it does not guess a guest identity.

## Artwork
Preserved 401 food IDs (369 approved hosted + 32 bundled) and 150 recipe
IDs (142 hosted + 8 bundled); no new or moved image binaries. Exact
approved-gallery origin/path and content identity stay checked.
Bundled recipe art now also checks original recipe signature, so a
custom/edited recipe reusing an ID cannot get an unrelated dish image.
Live anonymous sample retrieval: eight approved hosted files (strawberry,
cherry, bok choy, prawn, frozen chicken schnitzel, berry yogurt, chicken
bok choy and Indian red dal) all returned HTTP 200 WebP, exact recorded
bytes and SHA-256, immutable cache, CORS and nosniff. This is a bounded
spot check, not a new scan of all 511 remote assets. Original full-gallery
verification: [release record](hosted-gallery-release.md).

## Acceptance
Fixed synthetic Melbourne household with stock, actual purchase,
locked breakfast, editable lunch and dinner, and manual shopping.
Exercise Today review → adaptive comparison → keep original →
household scenario preview → Smart Basket comparison → My Week →
help article → direct basket; assert no unintended state changes,
no unexpected external requests, no horizontal overflow, one five-item
primary navigation at 320, 390, 768, 1024, 1440 and 1920 CSS px.
Responsive screenshot evidence uses Chromium simulated viewports,
not physical iPhone/iPad/desktop. Unknown prices remain unknown;
the synthetic household may have repeated basket options under
constraints and does not demonstrate real-world savings. No new cost,
external model, database or hosting service. Formal CI and review
are independent of a subsequent approved publication.
