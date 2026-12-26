> **Historical record only (superseded for visual decisions 26 Dec 2026).** Use [UI/UX Design System](ui-ux-design-system.md) as the current design authority; recorded past acceptance results are not current visual approval. Earlier photo, color, font and layout directions are retired.

# SpoonHop Mobile First (preview only)
- Priority: mobile, then tablet and desktop; existing five navigation destinations and backend unchanged.
- Native bottom sheet opens from the virtual fridge ingredient and text-first list name, with 44–52px targets. Quantity/position correction and actual Use/Waste/Adjust remain distinct business transactions; old detailed edit stays available.
- Camera and library controls are distinct native file inputs (capture environment only on camera). Photos, barcode decoding and receipt OCR retain local processing. Explicit storage and batch confirmation remain mandatory; no automatic import.
- Receipt review fields appear after recognized or manually entered rows; manual entry's optional metadata is progressively disclosed. Cooking uses the existing step and timer flow with large touch navigation and later use confirmation.
- Existing plan and shopping reconciliation retained. No new paid services or changes to D1, sync, identity, APIs, or quotas.
- Native dialog viewport sizing tracks visualViewport; safe-area padding and reduced motion preserved. PWA manifest includes original brand logo PNGs at 192 and 512 pixels plus existing SVG. Service worker cache revision bumped.
- Reviewed future art hooks: ingredient buttons and list rows, recipe cards, selected storage interior, actual instruction-matched cooking process, interactive passport cover. Missing approved illustrations remain text-first, no default photographs.
- Local/CI tests use actual browser engines in emulated mobile contexts, synthetic accounts and local SQLite. Barcode image decoding is actual; product lookup response is controlled fixture. Receipt OCR has independent image-based local test. No physical-device, native keyboard, camera permission, operating-system PWA installation or authenticated real-device D1 write is claimed by this test suite.
