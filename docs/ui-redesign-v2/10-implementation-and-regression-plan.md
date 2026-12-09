# Implementation and regression plan — after design approval only

No production redesign is implemented in this pack. A successful prototype interaction is not a production functional regression pass. Review-only static lab code must never replace business calculation or authorization services.

## Sequence and acceptance gates

| Phase | Work after approval | Gate before continuing |
|---|---|---|
| 1 | Design tokens and role shells | Approved palette/composition; all seven modules/subviews accessible as permissions allow; no DOM contract loss |
| 2 | Cashier selection, cart and persistent total | Matching prototype at 1024×768; barcode/search, multi-UOM, tariff, discount, quantity, customer, payment and return flows verified |
| 3 | Mobile recorder | 390×844 match; HPP protection; manual entry and QR pairing; queue/outbox delivery and retry; no duplicate submission |
| 4 | Dashboard | Real API-derived values only; filters/periods, HPP/profit computation and cash transfers preserved |
| 5 | Inventory and master data | Selection/edit/duplicate/delete, all UOM and warehouse dependencies, stock operations and permission gates preserved |
| 6 | Purchasing and operational documents | Cash/tempo purchase, supplier debt/cicilan, returns, date locks and stock effects verified |
| 7 | Reports and settings | Existing 36-report selection, filters, print/PDF/XLSX/CSV, backup/restore and role matrix verified |
| 8 | Auth, dialogs, notifications and states | Login/register/approval/lock intact; focus trap, restoration, errors and offline policy reviewed |
| 9 | Responsive refinement | All roles at 1440×900, 1024×768, 390×844; actual Android keyboard, glare and low-end performance checks |
| 10 | Full regression and FS review | Required functional/visual gates pass; unresolved baseline defects separately documented |

## DOM and event contract method

Before editing production, export current IDs, inline handlers and expressions, window globals, data attributes, name/type/value form contracts, static and dynamic selectors, descendant/sibling assumptions and template insertion targets. Reuse Antigravity's existing `scripts/dom-contract-check.mjs` and baseline JSON **as evidence**; do not replace the freeze inventory with the new markup to make checks pass.

Inspect every reparented region's callers: querySelector scope, closest(), children/index access, innerHTML replacement, delegated click listeners, active role containers, dynamic row IDs, table selection and focus lifecycle. Keep a region intact when selector coupling is uncertain. Preserving ID strings alone does not preserve behavior. Any required controller refactor gets FS review.

Run existing DOM checker against the selected implementation and compare static diffs against freeze `60c2a0d`. Verify init order, router history, stale references after rerender, permission-driven hidden states and all event paths. Do not prune inactive React files or dependencies during this study.

## Functional cases requiring actual execution

| Area | Required production regression |
|---|---|
| Authentication/roles | Admin, cashier, recorder; wrong PIN; pending approval; logout/lock; matrix allows/denies; HPP stays hidden from recorder |
| Pricing/UOM | Base and alternate units; eceran/grosir thresholds; price override permission; max discount; under-HPP approval; rounding |
| Checkout | Cash exact/short/excess; transfer; QRIS; Tempo/down payment/due date; cancel; receipt print/reprint; stock before/after |
| Order handoff | Recorder draft → incoming queue → cashier pull; displayed/hidden customer agree; selected tariff; duplicate pulls; changed stock |
| Offline | LAN down during draft/send; outbox persists across reload; reconnect/retry; HTTP vs WebSocket acknowledgement; idempotency; server restart |
| Inventory | Opening balance; UOM conversion; transfer; opname; mutation history; min/max stock; negative-stock policy |
| Purchasing | Supplier search; item addition; cash/tempo invoice; returns; debt payment; export and dates |
| Reports/settings | All report types/filters; exports parsed; print sizes; users; store settings; backups restored into disposable DB only |

Use a disposable seeded database and a second browser/device for synchronization. Do not run destructive tests against any store database. Capture expected data before and after each stateful test; UI appearance alone cannot establish stock/payment correctness.

## Visual and accessibility checks

Use the selected prototype as source of truth, compare matched content/viewports side by side, and review shell hierarchy, line wrapping, labels/units, table alignment, total prominence and CTA visibility. Test 200% zoom, contrast of selected/disabled/error states, keyboard navigation, labels, focus order/trap/restoration, screen reader status messages, reduced motion, touch target size and phone keyboard overlap. Browser geometry checks are necessary but do not prove accessibility compliance.

## Known baseline issues to separate from visual work

Earlier handoff reports 500s for warehouse transfer history/debt payments and missing stock-adjustment/cash-transfer endpoints. New isolated backend inspection produced warning requests too; this run did not repair or certify those endpoints. Other recorded baseline defects: Grosir default with Umum customer, hardcoded phone date/staff, native alerts, misleading shortcuts and queue/customer synchronization. Track these with FS, do not silently change them through template defaults.

## Build, rollback and review

Run `npm run build` from the frontend directory, not workspace root; run the contract checker; execute browser/functional cases above. Keep a snapshot of each approved phase and stop a phase when a feature fails. Revert only our own approved UI patch in an isolated checkout; never reset contributor changes or alter AE stashes. No automatic commit, push, merge or deployment. FS review is separate from design approval.

## Checks for this design pack

Prototype syntax, responsive geometry, local interactions and source-preservation checks are recorded in [QA evidence](evidence/qa-results.md). Production build and existing DOM checker are separately reported there. These checks do not establish full production feature parity.
