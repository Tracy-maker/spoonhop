# SpoonHop · Modern Culinary Studio — Tomato & Porcelain
**P0 permanent visual source of truth.** Owner confirmed 26 December 2026. This supersedes previous visual documents, mockup CSS and WanderWhiz-derived styling. No acceptance claim until the owner reviews the actual mobile previews. Mainland China Compatibility, Offline First and Free-tier Only remain P0.

## Design tokens and typography
The canonical tokens are in `src/design/tokens.css`; component/breakpoint rules are in `src/design/ui.css`. The historical CSS sheets have been retired. No per-feature overlay, old forest/sage palettes, Fraunces, or independent color constants. Extend these tokens deliberately only after design review. Brand:
- Tomato Red #B8332D: primary action and active navigation.
- Porcelain Blue #3556A6: contextual links, cabinets, schedules, passport.
- Egg Yolk Yellow #F4C86A: small accents and attention cues; dark text.
- Milk White #FFFDF9: foundation; Soft Peach #FCE9E4: selection/inspiration/danger backdrop depending on explicit labels.
- Cocoa Ink #302522: main text. Derived token shades for border, muted text, warnings, shadow and contrast. Never communicate safety or state by color alone.

System sans-serif with native supported CJK fallback, no external CDN or old font dependency. Use 20–29px mobile headings, legible body text, 16px inputs, use spacing scale 4/8/12/16/20/24/32, 8/12/18px corner scale, unified low-elevation soft shadow. Lucide outline functional icons; spoon mark unchanged in shape, red spoon on yellow field. Icon and manifest must agree. Prefer a label alongside an unfamiliar icon. At least 44px touch targets for core controls; native dialog and focus return; focus-visible porcelain outline. Animations 160–240ms only when useful; honor reduced motion. No playful mascot/chat or gratuitous movement.

## The five primary mobile pages
- **Today: working kitchen studio.** One contextual worktop with daypart, real stock-sensitive recipe pick, actual use-soon/batch actions and upcoming meal/shopping tasks. Action = recorded data/real workflow, not a second nav grid. Approved counter scene appears only when ready, not a fake photo or arbitrary raster. No duplicate navigation; no fake counts or savings.
- **Fridge: porcelain cabinet.** Three actual storage zones including pantry and freezer, physical open/close, spatial shelves, search and retained list mode. Click real batch to open a thumb-friendly editor, adjust +/- or storage, open, consume, discard, stock level, restock and details; explicit confirmation and tracked undo. Label quantity and freshness. Reviewed art may be shown; no substitute food picture. 
- **Cook: editorial studio.** Compact search and quick chips, secondary filters in disclosure. True matching and missing inventory, favorite, quick meals/packaged foods intact. Recipe step-by-step dialog with timer, manual review, actual stock and history updates.
- **Plan: calendar and meal cards.** Single week selector, optional date jump, quick choose/open/change, actual meal slots and shopping delta. Shopping list linked to plan and shopping-to-fridge handoff, no duplicate totals.
- **Kitchen: personal food journal.** Real passport and history, memories and saved recipes; reports, consumption/budget/waste and device/backup open on demand, not a wall of unverified statistics. Original currency retained, price sources/unknown states honest.

## Interaction and imagery
Use existing domain operations (add batch / receipt review / verified barcode confirm / stock change / cooking completion / shopping procurement / undo). Scanned result is a suggestion, confirm before storing. Do not fabricate market prices, safety, quantities, ingredient images, cooking instructions or passport stamps. Off-device identity and offline CAS remain unchanged. Existing user-uploaded photos/receipts stay distinct from default art.

Only mature semi-realistic anime culinary assets under `public/art` with reviewed registry entries (`src/visualAssets.ts`) and manifest (`docs/visual-assets-pending.json`). 205 pending: 132 ingredient/categories (includes frozen, convenience, snacks, cans, dairy, seasoning), 50 dishes, 9 scenes, 14 process. No real commodity stock photos, invented food proxies, low-quality cartoons, decorative AI character or generic fallback pictures. If art allowance is unavailable, text-first and functional architectural geometry is intentionally interim; genuine semi-realistic scenes remain pending. Only free generation, inspect before registration.

## Mobile First and internationalization
320/360/390/430 phone widths, safe-area insets, bottom nav, native bottom sheets responsive to visualViewport for keyboard; no horizontal overflow or clipped controls. Desktop/tablet adapt existing functions rather than shrinking desktop page. Device language by default, user choice independent of region/currency. All new UI strings use `tr` or bilingual label helper; Chinese and English are supported with reviewed labels, preserve original product names, provider values, currency, numeric IDs, user input. English fallback for untranslated historical labels remains a tracked limitation; no claim of complete localization.

## Acceptance and permanent governance
1. Verify actual source on unified PR against latest baseline. Lint against palette/fonts and deprecated sheets. No features/cost/DB/security changes.
2. Screenshot all five real pages at 390×844, inspect 320/360/430 and larger widths; native browser feature tests with both Chromium/WebKit. No screenshot of mockup is proof of deployed behavior.
3. Demonstrate genuine barcode decode + fixture lookup/explicit confirm, receipt import, quantity/use/open/restock, recipe cooking/timer, linked shopping/undo. Preserve all existing tests (auth, cross-account, encrypted offline reload, pricing and locale) and CI gates.
4. Check live private deployment exact asset hashes, anonymously denied API, actual owner only. Physical iPhone/Android camera/PWA, signed-in real device cloud, real mainland no-VPN access remain separate tests.
5. Owner confirms look **and** real experience; no merge/publication or statement of completion without this. Art and physical verification remain separate outstanding controls.
