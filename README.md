# SpoonHop

Little kitchen, big world. A mobile-first progressive web application for groceries, expiry tracking, regional cuisine discovery, cooking, meal plans, purchase prices, and reducing food waste.

## Run locally
Node 22+. Run `npm ci`, `npm test`, `npm run build`. For development, run `npm run dev`. Build automatically prepares OCR files from pinned npm dependencies. No paid API key or account required.

## Current prototype
- Five main views: Today, Fridge, Cook, Plan, Kitchen.
- Local-first IndexedDB, import/export, PWA app shell.
- Manual grocery entry, barcode decoding, Open Food Facts product query, receipt OCR (English, Simplified Chinese, Japanese, German), editable extracted lines and per-batch data.
- Regional currency selection (original purchase currency retained), recipe matching with near-expiry priority, manually defined cuisines, saved recipes, serving scaling, cooking timer, ingredient deduction, meal planning, shopping list, local purchase ledger.
- Recipe catalog is a small editorial starter set, not global completeness. No AI-generated recipe, photo recognition or live price guarantee. The dish-photo feature stores the chosen photo only for preview and asks the user for the name.
- Cloud account/sync and Open Prices integration are future work pending isolated verification. This prototype uses no cloud data store, no AI quota, and no retailer credentials.

## Security and privacy
No analytics or third-party trackers. Food photos and OCR images processed in the browser. The optional barcode lookup sends only a barcode to Open Food Facts; no secret is embedded. User records are stored locally by origin, not treated as cross-account storage. Export/import is explicit; backup is personal data. No secrets, receipts, real private data or generated dependencies in Git. ASVS coverage and real-device sync are not verified. Use-by expired ingredients excluded; confirm actual label and storage, and check allergens yourself.

## Sources and licences
Open Food Facts: https://world.openfoodfacts.org (ODbL data; attribution and compatible reuse required). Product availability varies. Tesseract.js and language data provide local OCR; dependencies retain their respective licenses. Fonts: Nunito and Fraunces (SIL OFL, via Fontsource). Recipes are original concise starter instructions. All example prices are sample data only.

## Deployment
Build output is suitable for static Cloudflare hosting, with a private prototype preview. Future production plan: separate Cloudflare Workers Free API with server-side quotas/cache, D1 isolated user workspaces, consent-based conflict-safe sync, and verification before publication. No paid plan or card.

## Visual direction update
Hero photograph: THLT LCX, [Sliced vegetables on brown wooden chopping board](https://unsplash.com/photos/sliced-vegetables-on-brown-wooden-chopping-board-xoWNIXzULMs), Unsplash License. Downloaded locally for privacy and offline loading. All dish SVGs are original illustrated serving suggestions, not images of verified finished recipes; generated deterministically by scripts/draw-food.py. Line icons: Lucide (ISC).
