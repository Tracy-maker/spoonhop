# Independent Australian grocery illustration assets (historical staging guide)

**Current state:** the reviewed assets are hosted on the approved independent Firebase Hosting Spark gallery. See [the hosted-gallery release evidence](hosted-gallery-release.md) for the active origin and full 401/150 mappings. The staging checklist below describes how activation was verified, not outstanding uploads.

The 32 bundled ingredient illustrations remain unchanged. The 369 new reviewed WebP cutouts are staged outside Git and outside user storage. The production registry is deliberately empty until an independent, account-confirmed no-charge static host is available. No R2 allocation, Worker code, D1/database binding, Firebase Storage bucket, or runtime image-generation API is needed. Firebase Hosting Spark uses a hard no-cost limit; exceeding limits pauses deployment/serving rather than enabling charges. Verify the exact project is Spark before using it (do not enable Blaze).

## Activation checklist

1. Confirm the actual owner account, a permanent free plan and no automatic charges/card requirement; do not provision a billable service. Obtain approval for a static-only Cloudflare Pages project, Workers Static Assets service, or Firebase Hosting on a confirmed Spark project, without Worker code and without Git integration.
2. Upload only the reviewed static artwork ZIP (369 `au/<canonical-id>/<sha-prefix>.webp` assets, `manifest.json`, `_headers`, `index.html`, `404.html`). Keep the existing production app and 32 bundled resources intact. File paths address immutable content; a visual update creates a new hash path.
3. Once the actual stable HTTPS origin exists, independently run:
   ```sh
   python scripts/verify-catalogue-artwork.py \
     --zip /path/to/spoonhop-static-artwork-staging.zip \
     --origin https://YOUR-CONFIRMED-PROJECT.pages.dev \
     --output src/catalogue-art-registry.json
   ```
   Replace the placeholder only with the confirmed project origin (a production Pages subdomain, project/account Workers subdomain, or Firebase Hosting web.app subdomain). The verifier matches every source catalogue ID, ZIP path, byte count and SHA-256 and verifies all hosted GETs, a HEAD, a missing path's 404, anonymous wildcard CORS, immutable cache header, correct MIME, no redirects, no credential allowance and nosniff. It writes the text registry only after the checks succeed. It does not upload or deploy.
4. Build and test the exact approved source; no `SPOONHOP_ARTWORK_LOCAL_TEST` in release jobs. The build refuses non-HTTPS, unexpected origins, and incomplete registries. Public Pages deployment source transformation must preserve the registry validation and service-worker replacement marker in `vite.config.mjs` and the exact remote image branch in `public/sw.js`, while retaining its existing base-path adjustments. The worker /catalogue-art endpoint continues to return 404 and does not touch R2. The application resolves reviewed logical asset paths to the fixed origin; user-provided links are never accepted.
5. Test the exact deployed application on mobile and desktop, including blocked/404 images, offline previously visited and unseen images, successful inventory entry and browser recovery. Verify actual hosted bytes, CORS, anonymous requests, no account cookies/referrers, and account/no-cost status. Only then publish the current application after the usual approvals.

The CDN stores only anonymous public art. The service worker admits exact approved image URLs, makes CORS requests without credentials or referrer, verifies content type, exact bound length and SHA-256 before caching, and caps its distinct artwork cache at 96 responses. Uncached pictures unavailable offline simply leave a labelled text control; cached images may still be displayed. It does not cache new arbitrary cross-origin requests, API/account/user data or unrecognised artwork. First loads before the worker controls the page still use anonymous, referrer-free image requests to the pre-verified immutable origin. This is not a food-identification, allergy or safety claim.

The verifier has an explicit loopback-only local fixture mode for disposable acceptance builds; never copy a test registry into a release. Local tests emulate the package headers and do not prove the real hosting provider serves them, that account quotas meet requirements, or that physical device PWA installation works.

## Recipe artwork (incremental)

The built-in recipe catalogue contains 150 unique recipes. The eight originally reviewed direct dish assets are preserved. Unmapped dishes remain honest missing-art states, not recycled from a different recipe. The versioned `docs/recipe-artwork-status.json` records the original exact 150 IDs and recipe digest; locally generated assets are still unavailable until hosted bytes pass verification.

The static gallery accepts only reviewed immutable `recipes/<recipe-id>/<sha16>.webp` files alongside the `au/` catalogue. The ingredient verifier accepts optional paired `--recipe-manifest` and `--recipe-dir` inputs. It verifies the source identity against the priority manifest, local bytes and every actual hosted anonymous GET (SHA-256, correct MIME, cache and CORS). The app also checks the exact recipe ID, name, ingredient quantities and steps before displaying a remotely registered dish. A changed/custom recipe never inherits an unrelated generated illustration. Partial recipe coverage is intentionally supported; missing images do not suppress a suitable meal.

Local fixture evidence on 31 December: all 369 new ingredient images and six first reviewed dishes verified as immutable CORS WebP, and the three empty-kitchen homepage recommendations plus a strawberry selection loaded at 390, 768 and 1440 CSS pixels. This is browser emulation against a local static fixture, not cloud deployment or physical-device acceptance. The production registry remains empty until a safe free origin is verified.
