# Final review blockers: corrections and validation

Follow-up: [10 — eight-workspace sidebar regression corrected](10-sidebar-workspace-limit-fix.md). Normal navigation is no longer capped at eight; only explicit extra copies retain the native capacity guard. The earlier policy and eight-test count below are historical; current tests total nine.

9 December 2026. **Restricted visual review on disposable QA data only. Not ready for unrestricted team testing, merge or release.** This report supersedes readiness statements in 07/08. Backend authorization P0 is confirmed, not merely unverified.

Worktree `E:\Capstone\toko-rina-ui-redesign-v2`; branch `feat/ui-reference-driven-redesign`; HEAD `60c2a0d92082d0547caf94e105a19da282563861`. Concept A, existing architecture, immutable DOM baseline and research pack retained. No business-service/backend changes, permission grants, mocks, AI-provider calls, commits, pushes, merges or deployment.

## Actual causes and fixes

| Issue | Root cause | Implemented correction |
|---|---|---|
| Cashier opening-stock exposure | Original ribbon always initializes `saldo-awal`; menu hiding did not guard content | Registry uses original 33 destination/permission mappings. Authorized defaults, guarded public/AppRouter navigation, restored-tab revalidation, unauthorized panel hidden/inert. Budi enters Stok Opname directly. Direct forbidden routes resolve to authorized workspaces. Matrix grants unchanged |
| Stale role/account state | Shared MDI DOM/list survived identity transitions | Capture then suspend shared DOM using original fresh-document actions; separate operational drafts and metadata by account/role in sessionStorage. Revalidate routes; exclude password/PIN/token fields; canonicalize cached labels, validate IDs, sanitize restored rows |
| Duplicate prompt on normal navigation | Native MDI capture still targeted `#app-ribbon`, while shell uses `#app-ribbon-nav`; earlier adapter covered only sales | Shared coordinator activates existing destinations. Explicit “Buka … di ruang kerja terpisah” retains original multi-instance prompt. Eight-workspace cap now refuses new destinations instead of automatically evicting unfinished work |
| Purchase draft rows lost | Original snapshot references `beli-grid-tbody`; actual target is `beli-f-grid-tbody` | Supplemental presentation snapshots restore rows, values and relevant original editor/payment context. Original services unchanged |
| Collapsed rails | Global sidebar offset subtracted 218px from a nested 176px toolbar | Scope offset to outer app content; nested toolbar uses available width. Rails 216px desktop/200px tablet; horizontal on narrow screens; one authorized subview shown directly. Measured desktop buttons 188×44px inside padded 216px rail |
| Weak active state | Base sidebar selector outranked active selector; separate title writers/native metadata disagreed | Correct specificity; resolve sidebar, submenu, breadcrumb, title and workspace labels from authorized actual route. Preserve original public select/close operations |
| Oversized confirmation | ID-specific max-width overrode utility/purpose rules | Remove redundant duplicate-ID override. Purpose sizing, responsive height/scrolling, focus lifecycle and differentiated actions. Actual 1400px → 448px at desktop; 360px on 390px viewport |
| Generic action cubes | Unrelated actions shared generic fallback | Semantic SVG mapping for create/edit/copy/delete/search/refresh/save/print/export/payment/users/permissions/warehouse/reports/settings. No dependency. Confirmation badge uses document SVG. Inventory cube remains meaningful; decorative emoji cleanup in every legacy table/QR state remains partial |
| Inventory/settings composition | Nested constraints and legacy control sizing | Clear titles/instructions, search separated from selector/actions, readable scrollable tables, grouped settings and consistent account actions. PIN display masked; original fields/handlers retained |
| Obsolete history period | November opname-history inputs had no IDs/handlers/controller readers and applied no filter | Clear demonstration dates; add read-only filtering of existing rows using real cached warehouses and original search. Operational dates/defaults unchanged. Empty-history case verified; populated boundary cases pending |

FS must review presentation integration: permission mapping, existing-invoice editors, pulled-order metadata, row sanitization and restore/recalculation order. Source contracts alone cannot certify these permutations.

## Confirmed backend P0 and FS handoff

Unauthenticated **GET-only** requests to disposable `127.0.0.1:5199` returned:

| Endpoint | Observed |
|---|---|
| `/api/items` | 200, 12 records, `buy_price` present |
| `/api/users` | 200, 3 records |
| `/api/settings` | 200, keys include `adminSecurity`, `matrixPerms` |
| `/api/operations/stock-opnames` | 200, empty list |

[Shape-only evidence](evidence/review-blockers/backend-auth.json); reproducible scanner `fullstack/frontend/scripts/audit-review-auth.py`. No response bodies/account values retained and no unauthorized writes attempted. Scanner credential boolean inspects top-level keys only; false does **not** establish absence of nested secrets.

Source: `fullstack/backend/server.js:167–177` directly mounts routers; preceding middleware is CORS/cache/activity logging. `routes/userRoutes.js:6–20` returns a user after PIN validation without issuing a signed session/token. Frontend hidden/inert content cannot secure these APIs.

**Owner: FS backend authentication/authorization maintainer.** Required correction: authenticated server identity, permission checks on reads/writes, confidential response projections and anonymous/cashier/recorder/admin tests. Review API compatibility and offline/LAN login impact separately. Re-run UI transitions after correction. This document is the concrete handoff; no external message or unauthorized backend change was made.

## Observed verification

| Check | Result / scope |
|---|---|
| Production build | PASS, 121 modules; existing >500kB chunk warning |
| Original DOM checker | PASS all 9 categories, 0 missing baseline contracts; baseline not regenerated |
| Extended local/pinned freeze | PASS 650 controls, 459 complete event expressions, 378 relationship references inventoried, service hashes unchanged |
| Automated routing/cache | 8 PASS: authorized defaults/direct routes, single-flag permutations, unknown roles, all 33 admin destinations, original mapping, account isolation, cached label/ID validation |
| Admin navigation/geometry | 7 modules × 4 viewports = 28 cases; active primary matches destination, no ordinary duplicate prompt or page overflow |
| Cashier | Authorized Inventory default, forbidden opening-stock/Settings direct calls guarded. Opname at all 4 sizes: no rendered HPP/financial totals, no wasted one-item rail/page overflow |
| Recorder | Independent login, manual catalogue/customer/tariff and pairing-close checked. Four viewports without rendered HPP/page overflow; no new delivery certification |
| Account/reload | Budi 3 × 78,000 draft retained after navigation and reload/reauthentication; Admin cart empty on identity transition. Quantity verified using live property rather than stale HTML value attribute |
| Multiple drafts/closing | Purchase original 2 × 52,000 = 104,000 survives navigation; explicit second instance empty; original restores correctly. Populated cashier close prompts; cancel retains 1 × 8,500. Empty report workspace closes directly |
| Dialog | Desktop 448px/mobile 360px; Cancel initially focused, background locked. Tab wraps; Escape restores barcode focus. Audit records 10 mounted modal panels; all validation/unsaved Escape variants not certified |
| Critical cash save | UI total 8,500, received 10,000, change 1,500. SQLite transactions 8→9; JL-20261209-0009 CASH/PAID, paid 8,500, receivable 0; QA-BAT 420→419. Other stock/product count unchanged. Printing not exercised |
| Repository protection | Main 264 and Antigravity 287 file hashes, HEAD/status/refs/stash unchanged. Redesign freeze HEAD, no staged files |

Viewports: 1440×900, 1920×1080, 1024×768, 390×844. These 36 geometry cases do not represent every subview or business flow.

Evidence: [validation](evidence/review-blockers/validation-final.json), [Admin](evidence/review-blockers/admin-layout-sweep.json), [cashier](evidence/review-blockers/cashier-layout-sweep.json), [recorder](evidence/review-blockers/recorder-layout-sweep.json), [reload](evidence/review-blockers/reload-final.json), [purchase drafts](evidence/review-blockers/purchase-drafts-final.json), [cash save](evidence/review-blockers/stateful-regression-final.json), [protection](evidence/review-blockers/repository-protection-final.json).

Initial mobile automation targeted off-canvas items without opening the drawer; that attempt did not navigate and was not counted as passed. All seven mobile cases were repeated through the visible drawer and active modules checked. Recorder JSON's generic `heading` query sees a hidden shared Admin heading; actual screenshot/visible accessibility tree shows Pesanan baru. That field is not used as a title pass.

## Actual production screenshots

Historical comparisons are not identical-data pixel diffs. Early `.png` captures contain JPEG bytes; use final `.jpg` below. No invented before screenshot for reviewer-only evidence.

| Area | Before | Corrected |
|---|---|---|
| Admin Inventory | [Earlier narrow rail](evidence/final-correction/inventory-center.jpg) | [1440](evidence/review-blockers/persediaan-1440-final.jpg), [1920](evidence/review-blockers/persediaan-1920-final.jpg), [1024](evidence/review-blockers/persediaan-1024-final.jpg), [390](evidence/review-blockers/persediaan-390-final.jpg) |
| Cashier Inventory initial | Reviewer report and frozen initialization source | [Authorized initial](evidence/review-blockers/cashier-inventory-final.jpg) |
| Opname | Reviewer report/frozen source | [1440](evidence/review-blockers/cashier-opname-1440-final.jpg), [390](evidence/review-blockers/cashier-opname-390-final.jpg) |
| Settings / active state | Reviewer report/source specificity | [1440](evidence/review-blockers/admin-sys-1440-final.jpg), [1024](evidence/review-blockers/admin-sys-1024-final.jpg), [390](evidence/review-blockers/admin-sys-390-final.jpg) |
| Confirmation | [Before geometry](evidence/review-blockers/confirmation-before-geometry.json), `confirmation-before-1440.png` | [Desktop](evidence/review-blockers/confirmation-final.jpg), [mobile](evidence/review-blockers/confirmation-mobile-final.jpg) |
| Purchasing | [Earlier composition](evidence/final-correction/purchase-workspace.jpg) | [1440](evidence/review-blockers/pembelian-1440-final.jpg), [390](evidence/review-blockers/pembelian-390-final.jpg) |
| Recorder | [Earlier phone](evidence/final-correction/mobile-catalog-390.jpg) | [390](evidence/review-blockers/recorder-390-final.jpg), [1024](evidence/review-blockers/recorder-1024-final.jpg) |

![Corrected Admin Inventory](evidence/review-blockers/persediaan-1440-final.jpg)

![Cashier authorized Inventory](evidence/review-blockers/cashier-inventory-final.jpg)

## Remaining gates

Backend auth P0 prevents unrestricted testing. Historical FS blockers remain: receipt `finalMetode` error after persisted save; alternate-UOM stock mismatch; warehouse/debt GET 500, missing adjustment/cash-transfer endpoints; queue/outbox acknowledgement/retry/duplicates/restart; credit due-date/customer-tariff semantics; export/download/XLSX compatibility. See 04/07 for prior actual cases. None becomes a pass through this UI correction.

Untested: all 426 parity rows; every subview/viewport; every inventory save/close/restore; purchase stock/debt writes; custom edit-only account reload; all invoice/pulled-order combinations; populated history boundaries; registration/approval/lock matrix; backup/restore; every modal validation/focus trap; actual 200% browser zoom; full contrast/touch audit; physical mobile keyboard/devices, thermal printer and LAN interruption hardware. Manual recorder entry remains; no AI integration or final six-feature selection assumed.

## Modified files and exact review commands

Corrective source: new `src/ui/routePolicy.js`, `roleNavigation.js`, `workspaceCache.js`, `dialogs.js`, `stockHistoryFilters.js`; changes to `conceptA.js`, `navigation.js`, `operationalWorkspaces.js`, `reportCenter.js`, `components/ui/icons.js`, `styles/concept-a.css`, `workspace.css`, new `review-corrections.css`, and bootstrap ordering in `src/app.js`. QA additions: `route-policy.test.mjs`, `audit-review-auth.py`, `verify-review-evidence.py`; previous tools retained, none imported into production.

Actual Git status: 6 tracked source files modified; research/Design Lab/copied audit and new UI/styles/scripts/docs untracked; no staged files. `git diff --stat` omits untracked implementation. Raw DB snapshots, source/protection inventories and phase ZIPs stay in ignored local evidence/runtime paths.

Recommended commit: `feat(ui): implement Concept A workspaces and correct review blockers`.

Commands below are for manual review/publication only; no staging/commit/push has been executed:

```powershell
Set-Location 'E:\Capstone\toko-rina-ui-redesign-v2'
git branch --show-current
git status --short
git diff --check
git diff --stat
git add -- fullstack/frontend/src/app.js fullstack/frontend/src/components/layout/HeaderBar.js fullstack/frontend/src/components/layout/Modals.js fullstack/frontend/src/components/layout/RibbonNav.js fullstack/frontend/src/views/tabs/LoginModalView.js fullstack/frontend/src/components/ui fullstack/frontend/src/ui fullstack/frontend/src/styles fullstack/frontend/scripts docs/ui-redesign/phase-2a/dom-contract-baseline.json docs/ui-redesign-v2 design-lab
git diff --cached --check
git diff --cached --stat
git diff --cached --name-only
# Inspect staged source and confirm runtime, credentials, DBs and archives are excluded.
git commit -m "feat(ui): implement Concept A workspaces and correct review blockers"
# Optional manual draft-review publication; FS/release gates remain blocked:
git push -u origin feat/ui-reference-driven-redesign
```

Frontend checks from `fullstack/frontend`: `npm run build`; `node scripts/dom-contract-check.mjs --verify`; `python scripts/capture-ui-contracts.py --verify`; `python scripts/capture-ui-contracts.py --verify-freeze`; `node --test scripts/route-policy.test.mjs`. Evidence verifier requires locally retained ignored snapshots, not fresh-clone CI.

Preview: [production application](http://127.0.0.1:5173/). If stopped, run `node scripts/review-server.mjs` from `fullstack/frontend`. Uses ignored disposable backend/SQLite on loopback 5199; never substitute a store DB. Seed credentials omitted from review documentation.
