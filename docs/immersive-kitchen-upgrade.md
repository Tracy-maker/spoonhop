> **Historical record only (superseded for visual decisions 26 Dec 2026).** Use [UI/UX Design System](ui-ux-design-system.md) as the current design authority; recorded past acceptance results are not current visual approval. Earlier photo, color, font and layout directions are retired.

# Immersive Kitchen & Interactive Experience
Baseline: GitHub main d5548f5; unified PR #2 ae8f60e; private preview v7 / source 8aeaec0. This iteration stays in the same PR and private preview. No new external service, AI endpoint, paid dependency or database migration.

## Design and behaviour
- Today: compact living kitchen with five accessible hotspots linked to actual pages and shopping section, local device time ambience, true inventory, meal and purchasing counts; conventional five-tab navigation remains.
- Fridge: list remains the default for efficient management; interactive mode uses the SAME inventory including batch IDs. Door, storage locations, category shelves and search are real controls; edits use existing purchase-safe adjustment, transfer, waste and undo flows.
- Spoon: voluntary local contextual recommendation card, no external LLM, no character, 15-minute/stock/budget/world/simple/meal replacement choices; excludes recorded use-by expiry and recorded avoided ingredients, not allergy certification. Costs require compatible original currency and known history. Meal replacement recommendations use the meal's actual date/servings and prior allocation; changes require confirmation.
- Plan: explicit move/swap/replace/serving adjustment with recalculated purchase requirements and undo; completed meals cannot be moved or overwritten. Manual shopping retained. No automatic change from recommendation.
- Cook: step-specific symbolic cues only where consistent with actual recipe text; custom independent timer with absolute deadline/pause/resume/reset, optional browser speech synthesis, traditional navigation and actual amounts/leftovers preserved. Optional feedback only added after successful cooking. Feedback editable or clearable without deleting cooking records.
- Kitchen: Food Passport and diary based exclusively on actual Cook log events; ambiguous legacy origin is not stamped, favorites are a separate wishlist. Regional/tradition stamps are not a claim of distinct country visits. No fictional savings/costs.
- Recipe catalogue: 50 original practical recipes, new regional coverage including Filipino, West African, Caribbean, plus additional Chinese, Japanese and German dishes; 50 Chinese names, 19 Chinese instruction sets (other translated content falls back to original).
- Local receipt OCR: append non-overlapping sections from long receipts and review together; German/Japanese summary and currency suffix parsing fixtures. OCR image upload remains device-side; real-world recognition may be inaccurate. Photos cannot establish safety/prices. Existing barcode, manual, recognition, backups and D1 CAS sync retained.

## Verification and boundaries
- User's final visual direction is warm semi-realistic animated kitchen and appetizing accurate dish illustrations, retaining suitable licensed photographs. Current CSS scene and line icons are ONLY an interim functional prototype. Final illustration assets depend on the existing free image allowance returning (scheduled 28 Dec); no paid generator or rough final artwork.
- No personal image is uploaded or stored in the cloud. A private authenticated photo attachment store is a separate unresolved implementation; the bounded 600KB snapshot must not become a photo store.
- Browser speech voice availability depends on OS/browser; browser controls work without it. Voice commands and verified voiced output on real phone not tested.
- Receipt fixtures and browser OCR are not representative of all actual supermarkets; overlapping sections require review, no PDF. COCO detector remains limited; no fabricated categories, new paid model or exact quantity inference.
- Existing D1 snapshot/CAS remains backwards compatible with optional recipe ID and feedback metadata, same schema version. Scaling large meal history and 600KB cloud payload remains a risk; no untested migration. Large recommendation scans can be optimized later with indexed allocation; no external calls.
- Physical iPhone Safari/Android camera, installable PWA, real phone↔computer authenticated cloud sync, global live prices remain Not Verified. Chinese interface translation remains partial.
- Do not merge Main or publicly release without Rita's approval, and do not treat private preview or CI alone as real-device acceptance.
