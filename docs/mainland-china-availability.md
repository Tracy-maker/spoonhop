> **Historical only — withdrawn by owner on 29 December 2026.** Mainland China and VPN compatibility are no longer product requirements. Active market: Australia. See [Australia scope](australia-catalogue.md).

# Mainland China access — P0 decision and verification
## Known facts, not actual mainland measurements
- Current owner-only URL is https://spoonhop-kitchen.ritayix.chatgpt.site/ . Sites manages the outer identity/session and forwards a trusted authenticated account header to the Worker. SpoonHop has no independent standalone registration, email/password recovery or production login provider. D1 isolates rows by server-authorized account; do not expose user data or replace this with client-supplied identity.
- OpenAI's published support list does not include China mainland. Do not assume a private ChatGPT Site session can be created/recovered there. Official: https://help.openai.com/zh-hans-cn/articles/7947663-chatgpt-and-openai-api-supported-countries-and-territories and https://help.openai.com/en/articles/9131992-chatgpt-and-api-services-in-unsupported-countries-and-territories .
- Cloudflare global network does not include mainland data centers; regional routing/latency is variable. The dedicated China Network subscription requires Enterprise and valid ICP filings. Official: https://developers.cloudflare.com/support/troubleshooting/general-troubleshooting/geographic-traffic-routing/ and https://developers.cloudflare.com/china-network/ . Free global D1 remains usable for overseas preview, but no mainland network guarantee.
- Alternative candidate **Tencent EdgeOne Makers Free** offers static SPA and functions; its mainland/default project preview link has a three-hour restriction, and stable custom domains serving mainland require ICP. Documentation: https://pages.edgeone.ai/zh/document/domain-overview , https://pages.edgeone.ai/document/billing-free-plan . Static migration is relatively simple; standalone account, secure DB/migration and stable compliant domain are separate prerequisites. No proven permanent free full replacement and no deployment or account created.
- Candidate **Tencent CloudBase** provides domestic web hosting and backend/auth. Official pricing describes a limited free experience tier, not an unlimited/permanent guarantee; account real-name verification and idle freeze conditions apply. https://www.cloudbase.net/pricing , https://docs.cloudbase.net/hosting/quick-start , https://docs.cloudbase.net/changelog/announcement/cloudrun-inactive-freeze . Backend/identity migration is medium-high cost, would need user authorization, proof of free tier, auth verification, migration and production safeguards.
- Independent Cloudflare Workers Free host may reuse code/D1 but auth would need independent implementation and real mainland reachability remains unverified. Do not confuse a new worker URL with China-compatible access.
- Decision: retain current private development site; before departure export backup and enable trusted-device offline access if supported. Compare independent free candidate endpoints using actual mainland broadband/mobile and auth test accounts after user explicitly approves a host; verify domain/ICP and billing requirements first. No bypass, forced migration or promise of full free nationwide availability.

## Dependency inventory
| Dependency | Current use | Offline/China degradation |
|---|---|---|
| Sites identity/session | Private preview + same-account server identity | P0 external limitation; no online sign-in guarantee in China |
| Cloudflare D1/Worker | Versioned source-of-truth account snapshot | Offline encrypted local copy with explicit unlock; reconnect requires same server identity + CAS |
| React/TypeScript, native system sans-serif, Lucide icons | Bundled, no external font CDN | Cached app assets; future fonts/illustrations bundled locally |
| Service Worker/Cache API | Shell and approved static assets only | Initialized app offline reload when shell cached; platform outer auth may still restrict access |
| COCO-SSD, TensorFlow, Tesseract (English, Chinese, Japanese, German) | Same-origin packaged resources, lazy-load on demand | Cache if already loaded; if model cannot load use manual/receipt text; face/food photo stays local |
| ZXing barcode | Bundled; selected photo decoded locally | Works once code chunk cached; otherwise manual digits/name |
| Open Food Facts/Open Prices | Keyless on-demand limited request adapters | Failed lookup does not block manual input/price history; no invented values; no extra providers |
| Analytics | No separate tracking provider in current app | No runtime dependency |
| Rate guard | Existing per-isolate sync + per-browser provider limits, 600KB body cap | Pauses, no unlimited retries; exported backup before migration |

## Acceptance gates
| Scenario | Required real test |
|---|---|
| First launch / stable HTTPS | Mainland Android & iPhone, home broadband and mobile data, cold cache, no VPN |
| Registration/re-login/reset | Independent identity and email delivery/recovery, same account on both devices |
| PWA | Physical installation, reopen, version updates from stable link, old cache safety |
| Core flows | Manual/photo/receipt/barcode fallback, pantry/plan/quick meals/spending, offline edit and encrypted local persistence |
| Reconnect | Same account and revision; offline operation replays once; different account and conflict must fail closed |
| Continuity | Export/import with synthetic Australian records then CNY/Chinese or independent language switch; original AUD untouched |
| Privacy | No auth/data API responses in SW cache, account-scoped encrypted opt-in offline copy, user-controlled delete |
| Costs | No card, paid resources, paid APIs or auto-overage, source limitations clearly marked |

Mark separately: code review, synthetic browser/Worker checks, overseas checks, physical-device checks, mainland home broadband/mobile checks. **Mainland physical-network and re-login status: NOT VERIFIED. P0 public-release compatibility claim blocked.**

## Implemented offline control
Optional trusted-device vault: AES-GCM encrypted IndexedDB record, PBKDF2 250,000 iterations and random salt/IV, passphrase never persisted or uploaded. The app starts locked after reload and requires explicit unlock. Cloud scope is an opaque server-derived account fingerprint, not a client-selected user ID; server rejects mismatched expected scope. A CAS sequence protects concurrent tabs of the same browser. Local edits are queued and saved as encrypted snapshots; cloud reconnect authenticates the original account and checks its revision; a conflict retains local copy instead of silently replacing it. User export remains the portability/recovery safety net. Offline vault deletion is explicit and requires online matching account and unlocked copy; no server records deleted.
Service worker validates/prefetches the app shell and its exact versioned JS/CSS before activation. It does not cache login pages or private data; model files cache only when used. First access without network/outer authentication cannot be guaranteed. The vault is not a mechanism to bypass provider geo restrictions/authentication; it is a local data feature for a previously initialized device.

## V16 feasibility recheck (2026-12-28 AEDT)
- OpenAI's current supported-region list and Cloudflare's current China FAQ were rechecked. Cloudflare explicitly says Pages is not available inside its mainland China network; Enterprise and ICP are required for its dedicated China service. https://developers.cloudflare.com/china-network/faq/ and https://developers.cloudflare.com/china-network/get-started/
- EdgeOne Makers' current domain overview confirms the overseas/global-excluding-mainland region does not require ICP, but this is not evidence of reachable mainland login or stable latency. https://pages.edgeone.ai/document/domain-overview
- CloudBase's official update dated Dec 24 2026 adds free cloud-container idle freeze after 7 days; its pricing lists a renewable six-month free environment, not guaranteed permanent availability. https://docs.cloudbase.net/changelog/announcement/cloudrun-inactive-freeze and https://www.cloudbase.net/pricing . Avoid adopting a host that needs recurring manual intervention merely to preserve availability.
- Preferred conservative sequence: keep existing site and D1 unchanged; verify a separate stable free ingress and independent authentication in a synthetic environment before approving any migration. Use a server-generated stable internal account identifier, authenticated account-link verification (no email-string matching), versioned export validation, and rollback. A stable URL alone cannot solve auth availability. Migration/host procurement is not approved; no account or infrastructure has been created.
- Phase 2 shell caches the core scenes and exact app bundle; optional art is fetched and cached when used, capped at 96 optional art requests. Missing art offline stays text-only. Actual mainland home broadband, cellular, first login, password recovery and physical installation are still NOT VERIFIED.
