# Review 9 December 2026 — Concept A structural correction

Read [09 — latest review blockers](09-review-blockers-and-validation.md) for subsequent routing/session/layout corrections and confirmed backend authorization P0. This document preserves earlier evidence; latest status is restricted visual review on disposable data only.

**WIP for team review. Not approved for merge, release, or production use.** The latest instruction supersedes the earlier cashier-only rollout gate: independent frontend work continued while FS blockers remain open. Historical documents 01–10 are preserved.

## Implemented production experience

| Area | Structural change | Observed evidence / remaining gate |
|---|---|---|
| Shell | One role-aware module sidebar; contextual task navigation; workspace drafts in a popover. Sales rare actions move into a contextual menu. Purchasing, inventory and settings use task rails | Admin modules and Budi restrictions observed. Full matrix permutations pending |
| Cashier | Catalogue/search/category → persistent editable order → dedicated payment sheet; direct history and incoming orders | Tablet 1024×768 sale saved. SQLite: 7→8 transactions, new invoice JL-20261209-0008, total/paid ledger 78,000 CASH, stock QA-BES 85→84. UI received 100,000 and showed change 22,000. Other fixture stocks unchanged |
| Products | Compact list left; selected product detail right; add primary; edit/detail and duplicate/delete contextual; mobile detail dialog | Add/edit/duplicate/delete on disposable zero-stock QA products; product count 12→13→14→12. Drawer Escape restores selected-row focus. HPP absent for Budi. Full pricing/UOM CRUD boundaries pending |
| Recorder | Shared customer/tariff context; catalogue barcode/name search; draft tab; persistent review/send; payment details disclosed separately; real current date and staff source | Search, add, quantity 1→2, total 65,000→130,000 observed. 390/360 widths without page overflow; footer remains within 500px viewport simulation. Physical Android/keyboard and full delivery remain pending |
| Incoming orders | Searchable list plus selected-order inspection; original pull button invoked from detail | Actual `/api/sales-orders/submit` QA fixture inspected and pulled to cashier with matching customer and item. This is not recorder E2E or complete acknowledgement certification |
| Reports | One searchable/category explorer for all 36 original entries; independent list/results scroll; one export toolbar; Data View separate from official Print Preview | 36/36 entries opened; table text equals original printable table for each. Search “posisi” gives 1 result; inventory category has 10 entries. Print Preview toggles correctly. Budi sees 7 authorized sales reports. Keyword filtering needs follow-up: first observation did not narrow stock positions. Download monitoring timed out; exports not certified |
| Purchasing | Document composition left, supplier/terms right, original totals/actions in sticky checkout region | Product search/add, quantity 2 × 62,000 = 124,000, tempo/date controls observed. No purchase save/stock/debt certification. Latest sticky-footer refinement needs another screenshot |
| Inventory/settings | Task-based navigation with original operational subviews. User table presentation masks PIN hints; controllers unchanged | Stock-position navigation observed. PIN mask implemented but final browser verification remains pending. Operational writes, backup/restore and complete accessibility pending |
| Contacts | Customer/supplier list-detail patterns using existing authorized table data and original row action adapters | Customer list rendered; final corrected contact-title mapping and action parity need follow-up |
| Dashboard/auth/global | Existing real-state overview and Concept A foundations retained; financial additions permission-gated; login/dialog focus handling | Login in all three roles observed. Full dashboard fidelity, registration/approval/lock/logout matrix remain partial |

Production code uses existing services and real state. Design Lab synthetic state is not imported. No business service, backend, schema, package/lockfile, inactive React source, or AI stash was changed. No dummy AI features or provider requests were added. Main AI remains team-trained; optional API support must enter through editable, manually confirmed draft review with a complete manual path. No final six-feature selection is assumed.

## Source fidelity and compatibility

Actual Design Lab `lab.js` renders four Concept A screens: dashboard, pos, mobile, inventory. Exact tokens remain primary #285CAA, hover #214C8D, ink #253242, muted #657080, line #DFE3E8, soft #EDF2F9, surface #FFFFFF, background #F5F6F8, radius 8px. The production inventory reference maps to the product master-detail experience; operational stock tasks remain separate.

Intentional differences: neutral product-photo placeholders instead of prototype illustrations; actual role permissions/data; production-only UOM, debt, return, drafts, approval and export controls remain accessible through context. Screenshots establish observed composition, not full design-signoff. The final fidelity gate is **partial**, especially dashboard, contact forms and remaining operational subviews. This report does not label every screen complete.

Original immutable DOM baseline is unchanged. Original IDs, full handlers, controls, row-cell order, combo descendants, insertion targets and business services remain. Cashier payment stays within its draft snapshot container; purchasing controls remain within `#subview-beli-form`. Recorder search forwards into the original catalogue filter; original scan/dropdown handlers remain. Queue detail invokes the original first card button, preserving its descendant assumption. Report buttons retain IDs/handlers in the new explorer; hidden compatibility containers preserve selectors and dropdown targets.

Checks observed: frontend build; all nine original DOM-check categories missing=0; 650 controls and 459 full event expressions preserved; 378 frozen relationship references inventoried; service hashes unchanged. Additional `--verify-freeze` compares directly against pinned commit 60c2a0d92082d0547caf94e105a19da282563861 in memory, without rewriting a baseline. It normalizes text line endings only for Git-source comparison. The local full inventory is retained privately and excluded from review staging.

## Journey observations

Interaction = one activation, field fill, or keyboard command; not characters or elapsed time. Original counts are source walkthroughs and prior QA, not a controlled usability study. See 03 for cashier details.

| Task / starting state | Original | Redesigned observed path | Limitation |
|---|---|---|---|
| Add visible product, cashier already open | Fill search + select: 2 | Select catalogue product: 1 | Search/barcode path still available |
| Change quantity | Edit field: 1 | Edit inline field: 1 | No artificial click-saving claim |
| Cash payment, item already chosen | Amount + save: 2 | Checkout + amount + save: 3 | Deliberate review step; total remains visible |
| Find report, Reports already open | Locate/expand category + select: 2 | Fill search + select: 2 | Removes long accordion scrolling; no measured speed claim |
| Inspect product, list already open | Select then edit form to inspect: 2 | Select row: 1 | Edit still separately available |
| Recorder find/add/review | Search on draft or change catalogue context | Fill unified search + product + draft: 3 | Existing catalogue selection can switch draft automatically; no universal reduction claimed |
| Incoming order inspection | Read compact card; pull directly | Select card + continue: 2 | Explicit inspection adds a step; original direct pull remains |

## Failed / open gates

- **FS printing:** existing callback throws `finalMetode is not defined` after persisted sale. Receipt/reprint not passed.
- **FS UOM stock:** 1 DUS/20 SAK displayed reduction differs from SQLite raw-quantity reduction. Critical inventory blocker.
- **FS sync:** full recorder acknowledgement, retries, duplicate pull, restart and LAN interruption remain unverified; prior outbox copy can coexist with socket-visible order.
- **FS endpoints/schema:** warehouse history and debt payments 500; stock adjustment/cash transfer 404, as recorded in 04. No mock endpoint added.
- **FS report exports:** exporter currently produces Excel `.xls`, not XLSX. PDF/print/export files require verification; CSV download monitoring timed out.
- **FS baseline follow-up:** default wholesale/customer semantics, due dates, native alerts and misleading legacy shortcuts. New product test showed auto-generated barcode when package barcode remained empty; classification requires frozen reproduction.
- **New presentation regression corrected:** repeated unconditional navigation attribute writes starved the browser; guarded updates fixed the loop and subsequent login/sale/CRUD passed. Contact detail title initially used the type column; header-derived mapping corrected it, final retest pending.
- Full per-role subviews, stock operations, purchasing writes, returns variants, auth approval, backup/restore, actual 200% browser zoom, complete keyboard/contrast/touch audit and physical devices remain open. Browser viewport reduction is not physical keyboard/zoom proof.

## Evidence and review

New screenshots and focused results: `evidence/final-correction/`. `reports-36-browser.json`, `stateful-regression-results.json`, `master-delete-results.json`, `queue-inspect-pull.json`, role/drawer/mobile geometry and preview consistency distinguish observed checks. Prior functional cases in 04 remain historical evidence. Raw snapshots and phase ZIPs are retained locally but excluded from staging. No real store DB was used.

Repository protection verified 264 main-checkout files and 287 Antigravity files: hashes, HEAD, complete untracked status, refs and AE stash unchanged. Redesign branch remains `feat/ui-reference-driven-redesign`, HEAD 60c2a0d, no staged files. No commit, push, merge or deploy performed.

Before merge, FS must review moved presentation boundaries, permission mapping, focus lifecycle, customer-display compatibility and the critical business defects. Re-run blocked cases on a fresh disposable database after FS fixes. This is a concrete WIP review branch, not a release candidate.

## Local preview

Open http://127.0.0.1:5173/ . If stopped, run `node scripts/review-server.mjs` from `fullstack/frontend`. It uses loopback 5199 and ignored disposable runtime data. On a fresh clone install locked frontend/backend dependencies first. Existing test credentials are intentionally omitted from committed documentation. Design Lab: `node design-lab/serve.mjs` from repository root, then http://127.0.0.1:5190/ .

## Suggested commit and exact review commands

Run these yourself after reviewing the files. None has been executed to stage, commit, or publish.

```powershell
Set-Location 'E:\Capstone\toko-rina-ui-redesign-v2'
git status --short
git diff --check
git diff --stat
git add -- fullstack/frontend/src/app.js fullstack/frontend/src/components/layout/HeaderBar.js fullstack/frontend/src/components/layout/Modals.js fullstack/frontend/src/components/layout/RibbonNav.js fullstack/frontend/src/views/tabs/LoginModalView.js fullstack/frontend/src/components/ui fullstack/frontend/src/ui fullstack/frontend/src/styles fullstack/frontend/scripts docs/ui-redesign/phase-2a/dom-contract-baseline.json docs/ui-redesign-v2 design-lab
git diff --cached --stat
git diff --cached --check
git diff --cached --name-only
# Inspect the staged diff and sensitive-file review before continuing.
git commit -m "feat(ui): implement Concept A commerce workspaces for review"
git push -u origin feat/ui-reference-driven-redesign
```

Do not force-add ignored runtime, snapshots, archives, credentials or databases. Original source already contains seed/default auth values; this change does not introduce real credentials. Review existing auth exposure separately with FS. Draft PR text is in 08. No automatic GitHub publication is authorized.
