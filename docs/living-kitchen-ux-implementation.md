# Living Kitchen UX reset — implementation, 29 Dec 2026
Approved design review: `3e5b4e3`. Production baseline: `68d3649`.
This branch is an independently reviewable implementation, not a production release.

* `KitchenWorkspace` is the shared device-aware navigation and task shell. Desktop uses a compact rail and header, tablet uses split storage workspace, mobile uses the existing five bottom destinations. All screens remain under the real App/useKitchen session.
* Today uses actual scene objects and separate matched dish artwork, three storage/cooking hotspots, and the real recommendation/attention/meal/shopping actions. Missing artwork falls back to the existing truthful selection states.
* Cook is organised in semantic DOM regions (intent, optional filters, feature, catalogue); the recipe calculations, recipe identity and favourites remain unchanged. 
* Fridge uses existing grouped and paged real inventory, inspection workspace and quick edit. Configuration lives in Settings. Find recipes uses existing search; corrections and usage retain their separate business meaning.
* Plan keeps the real civil-date calendar, cooking records, substitutions and shopping demand. Desktop dragging calls the existing validated changeMeal transaction; the existing Change dialog remains the keyboard and touch fallback.
* Journal groups finance and utilities together, with cooking memories and Food Passport beside it on larger screens. Grocery capture, shopping and cooking continue to use the original full task components, not the sample prototype.
* No new external service or dependency. No changes to storage model, business rules, authentication, worker database schema, free-tier policy or original data.
* Local Worker acceptance uses isolated in-memory SQLite and synthetic identities, not the owner's private kitchen. Browser emulation does not establish physical-device, actual OCR-provider availability, or mainland-China connectivity. Confirm with the owner before promotion.
