# Concept A production implementation

Git integration authorization and current gate: [12 — merge stopped on confirmed security/data-integrity blockers](12-git-integration-gate.md). Feature-branch review publication does not clear those gates. Local historical archives, snapshots and unreviewed screenshots are excluded from publication.

Latest polish: [User management and permissions](11-user-management-polish.md): compact actions/identity, masked forms, pre-insertion credential-safe table projection, responsive permission groups and evidence. Backend credential-body logging remains a confirmed FS blocker in addition to authorization.

Latest focused fix: [sidebar navigation remains available beyond eight workspaces](10-sidebar-workspace-limit-fix.md), with draft/reload regression evidence. This supersedes the earlier normal-navigation capacity policy in 09.

Status: **Restricted visual review on disposable QA data only; not ready for unrestricted team testing, merge or release.** Latest corrections and confirmed backend authorization P0: [review blockers and validation](09-review-blockers-and-validation.md). See also historical [structural review](07-final-review.md) and [draft PR](08-draft-pr.md).

The production cashier now uses one module sidebar, one contextual sales menu, unified barcode/product search, category filters, an order workspace, inline quantity/unit editing, contextual price/discount controls, persistent total and a dedicated payment sheet. Incoming orders and history are direct actions. Existing multi-workspace drafts remain available through “Ruang kerja”; normal navigation reuses existing work without the redundant duplicate prompt. The explicit additional-workspace action retains the original create/continue dialog.

All business services and backend source remain unchanged. The static Design Lab is not the running application. The preview serves the real production frontend and a disposable copy of the existing backend, with labelled QA fixtures.

## Preview

Open [production UI preview](http://127.0.0.1:5173/). Existing disposable seed credentials are omitted from review documentation.

If stopped, run from `E:\Capstone\toko-rina-ui-redesign-v2\fullstack\frontend`:

```powershell
node scripts/review-server.mjs
```

The runner serves Vite on loopback 5173 and the disposable backend on loopback 5199. Runtime data and logs live in ignored `implementation/.runtime/`. It never opens an existing store database. Dependencies currently reuse the existing frontend installation through a local junction; no package or lockfile changes were made. On a fresh clone, install the locked dependencies normally first. Stop this runner with Ctrl+C. Do not substitute a store database.

For repeatable QA fixtures, run `python scripts/seed-review-data.py` after the disposable backend initializes. The alternate-unit case additionally uses `python scripts/seed-review-data.py --uom` (1 DUS = 20 SAK, price Rp1,250,000). Seeding inserts missing fixtures without resetting existing stock or transactions and preserves the initial seed evidence. Historical snapshots show the UOM fixture added after the initial payment cases.

## Review material

- [Approval, scope and safety](01-approved-decision-and-scope.md)
- [Feature parity matrix](02-feature-parity-matrix.md) and [machine-readable inventory](feature-parity.json)
- [Cashier UX and interaction counts](03-cashier-ux-and-journeys.md)
- [Regression results and baseline defects](04-regression-and-baseline-defects.md)
- [Phase status, AI readiness and FS handoff](05-implementation-status-and-fs-review.md)
- [Exact Concept A tokens](06-concept-a-tokens.md)

## Current critical gates

0. Server authorization: unauthenticated GETs return item buy prices, users, settings and operational history. Confirmed P0 requires FS backend correction; frontend guards cannot secure endpoints. See 09 for evidence and handoff.

1. Receipt printing: sale persists, then the unchanged legacy print callback throws `ReferenceError: finalMetode is not defined`. A native success message is not a print pass.
2. Alternate UOM stock: 1 DUS with conversion 20 displays a 20-SAK reduction, while SQLite reduces base stock by 1. Expected 145 → 125; actual 145 → 144. Conversion pricing persisted correctly. Stock parity fails.
3. Queue/outbox acknowledgement: an offline order persists across reload; a socket-visible order can coexist with its pending outbox copy. Complete retry, duplicate pull and restart behaviour remains unverified. A direct API fixture test does not certify recorder delivery.

Other confirmed baseline failures: warehouse-transfer history and debt-payment GETs return 500; stock-adjustment and cash-transfer GETs return 404. Full functional parity, physical devices, actual 200% browser zoom, thermal printing and all-module release readiness are not certified.

Earlier implementation passes remained uncommitted at freeze `60c2a0d`. The authorized Git integration pass is recorded in 12 and the final chat report; its hashes/publication status supersede historical status notes. No production deployment is part of this work.
