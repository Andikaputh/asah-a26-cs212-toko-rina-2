# Regression evidence and baseline defects

All stateful cases use the disposable `.runtime/backend/database/pos_tokorina2.sqlite`. No store database was opened or modified. QA-labelled material fixtures and the backend's original synthetic products/accounts were used. Existing backend and legacy service hashes remain unchanged. Results below deliberately separate UI feedback from persisted data.

## Observed functional results

| Case | Expected and actual result | Status / evidence |
|---|---|---|
| Cash sale, quantity and discount | 2 × 65,000 − 5,000 = 125,000; received 150,000; change 25,000; stock 148 → 146 | Pass: `cash-regression-result.json`, `cash-before.json`, `cash-after.json` |
| Bank transfer | BCA, 78,000, fully paid; item stock 86 → 85 | Pass: `payment-method-regression-results.json` |
| QRIS | QRIS, 28,000, fully paid; item stock 36 → 35 | Pass: same result file, snapshot before return |
| Tempo/down payment | 165,000 sale; paid 50,000; receivable 115,000; `PENDING_TEMPO`; stock 23 → 22 | Amount/status pass. Existing cashier leaves `due_date` empty; due-date support is not certified |
| Wrong cashier PIN | Original login rejects invalid PIN and retains login view | Pass: `wrong-pin-feedback.json` |
| Stock shortage | Quantity 999 with 146 available rejected | Pass: `stock-guard-feedback.json`; no new transaction or item-stock change |
| Under HPP, cashier | 50,000 unit price below 52,000 HPP rejected | Pass: `hpp-guard-feedback.json`; same unchanged business rows |
| Discount approval declined | Original native PIN prompt appears at 15.4% discount; cancel aborts | Pass in Chrome: `discount-declined-feedback.json`, `approval-regression-result.json` |
| Discount approved | Existing admin verification allows 55,000 sale by Budi; one sale added; stock 146 → 145 | Pass: `discount-approved-feedback.json`, `approval-regression-result.json` |
| Alternate-unit price | 1 DUS with conversion 20 displays and stores price/total 1,250,000 | Pricing pass; stock fails below |
| Alternate-unit stock | Expected base stock 145 → 125. Native UI reports 125. Actual SQLite stock is 144 | **Fail, baseline FS blocker:** `alternate-uom-regression-result.json` |
| Receipt print | Sale 89,000 saves and stock changes, then callback throws `finalMetode is not defined` | **Fail, baseline FS blocker:** `print-feedback.json`, `browser-errors.json` |
| History round trip | Quantity, payment amount and total remain when returning to existing cashier work | Pass: `draft-navigation-result.json` |
| Additional order drafts | New workspace is empty; original restores quantity 3 and payment 200,000 | Pass after menu placement fix: `multiple-order-drafts-result.json`; prior failed observation retained separately |
| Cancel order | Original reset clears active rows and total; no checkout API called | UI pass: `cancel-result.json`; later snapshots retain seven sales |
| Return of base unit | Existing return flow stores a 28,000 return and one return item; QA-PAK stock 35 → 36 | Stock/return persistence pass: `return-regression-result.json`. Refund accounting and all report interpretations are not fully certified |
| Offline recorder send | Existing UI saves an order to outbox after HTTP failure | Pass for persistence: `outbox-offline-before-reload.json` |
| Reload while outbox pending | Same invoice/items remain in storage after reload | Pass: `outbox-after-reload.json` |
| Retry / acknowledgement | Socket opens and order can appear server-side, while local outbox remains pending | **Incomplete:** `outbox-retry-final.json`, `outbox-after-cashier-pull.json`. Do not claim end-to-end acknowledged delivery |
| Duplicate API submit | Two POSTs of QA-HANDOFF-01 produce one pending entry for that ID | API fixture pass: `queue-api-fixture.json`; does not prove duplicate-pull/restart safety |
| Queue pull | Original order contents populate cashier without moving stock; real customer field is set | Pass for selection/population; full customer/tariff delivery semantics remain limited by baseline issues |
| Customer label after pull | Originally display said Umum while submitted value was Toko Berkah. Adapter now displays actual submitted value without changing it | Corrected presentation defect: `queue-customer-baseline-mismatch.json`, `queue-customer-display-fixed.json` |

Work-shift records change on legitimate cashier login. Guard-result assertions compare transaction/item data, rather than falsely asserting that every database table is byte-identical after login. Return records are separate from the original transaction record; the original stored sale status remains PAID while the UI derives return information. This run verifies return rows and stock, not the complete refund ledger.

## Confirmed baseline FS issues

| Issue | Impact | Owner / required action |
|---|---|---|
| Print callback references block-scoped `finalMetode` outside its scope, legacyLogic.js around line 6400 | False native printed-success feedback; receipt callback fails | FS sales/printing: review scope fix, receipt payload and print/reprint regressions |
| Frontend converts DUS to 20 base units; backend persists decrement of raw quantity 1 | Stock divergence after alternate-UOM checkout | FS inventory/transaction repository: decide authoritative UOM conversion, stored HPP unit and stock movement contract; retest atomically |
| Warehouse transfer history GET 500: missing `t.created_at` | History unavailable | FS inventory/schema migrations |
| Debt-payment GET 500: missing `ref_no` | Debt history/payment workflows cannot receive a full pass | FS finance/schema migrations |
| Stock-adjustments GET 404 | Adjustment workflow endpoint unavailable | FS inventory/API |
| Cash-transfers GET 404 | Cash-transfer workflow endpoint unavailable | FS finance/API |
| Outbox still pending after socket-visible order and cashier pull | Ambiguous acknowledgement and potential retry after a pull; restart/idempotency still unverified | FS synchronization/queue protocol |
| Queue count includes stale/empty presentation and empty-message text can coexist with cards | Queue status is misleading | FS queue renderer; presentation review |
| General retail customer initially uses Grosir, hardcoded recorder date/staff/invoice, legacy native alerts and misleading shortcut messages | Existing UX and data-context risks | FS frontend review; preserve semantics until separately resolved |
| Cashier Tempo leaves due date empty | Date-specific credit workflow unverified | FS sales/credit contract review |

Endpoint failures were observed against the actual disposable backend; see `baseline-endpoint-results.json`. No missing endpoint was simulated, no backend schema was patched, and no stock discrepancy was “fixed” with frontend mock data.

## New presentation regressions found and corrected

- Initial inherited body utilities produced dark backgrounds and unreadable text in new regions; explicit Concept A surface/text tokens fixed this.
- Initial tablet payment block fell below the viewport; replacing the always-visible payment block with a focused sheet and persistent order footer resolved the task composition.
- New workspace menu initially overlapped its additional-order action; a flow-based popover fixed hit targets. The failed observation is preserved in `multiple-order-drafts-result-pre-fix.json`.
- Early mount lookups queried detached new nodes. Mount order/local-node queries were corrected. Historical development errors remain in `browser-errors.json`; they are not hidden as baseline defects.
- Frame-throttled updates could briefly show stale presentation totals in a background Chrome tab. Batched microtask refresh now mirrors controller state promptly.
- Narrow/zoom-equivalent order checkout initially fell below the viewport. The compact order footer was made persistent; final geometry is recorded separately.

## Accessibility and environment limits

Observed: Ctrl K search, Alt P payment with amount focus, Tab/Shift Tab containment, inert background, Escape close and focus restoration; labelled visible inputs; visible focus styles; reduced-motion transition suppression; desktop/tablet no horizontal document overflow. `keyboard-accessibility.json`, `cashier-responsive.json`, `reduced-motion.json` record results.

720×450 tests responsive reflow equivalent to halving a 1440×900 CSS viewport. It is **not an actual 200% browser zoom test**. A Chrome screenshot timed out at that size; geometry was observed. Native `prompt()` is unsupported by the in-app browser, so approval cases were executed in real Chrome. QR camera scanning, physical Android keyboard overlap, glare, touch accuracy, thermal hardware, physical LAN interruption, server restart and complete retry acknowledgements were not certified. No physical-device validation is claimed.

Not yet fully executed: retail/wholesale threshold boundaries, all override permissions, admin under-HPP approval, rounding policies, all cancellation/return variants, receipt reprint, every report/export, purchasing/debt, backup/restore, registration/pending approval, full role-matrix coverage and all operational subviews. Source preservation and screenshots do not substitute for these cases.
