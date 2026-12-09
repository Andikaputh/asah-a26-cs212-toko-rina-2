# Cashier UX transformation

The first implementation retained the legacy stacked ribbon/submenu/workspace bars and a transaction form with most controls visible at once. The user's course correction rejected that composition. Useful tokens, the source-contract baseline, icons and global style bridge were retained. The cashier was then rebuilt around product selection, order review and payment.

## Before and after

| Aspect | Frozen production experience | Redesigned experience |
|---|---|---|
| Navigation | Header, module ribbon, submenu row, open-tab row | Module sidebar and one contextual menu; saved work is a popover |
| Finding products | Barcode/name autocomplete; no browsable production catalogue | One original search input powers barcode entry and real-state catalogue filtering; category buttons and product list |
| Current order | Wide nine-column table; transaction metadata and payment share the page | Persistent order pane; quantity and UOM inline; price/discount revealed per line |
| Metadata | Invoice, date, customer and tariff visible together | Customer/tariff stay visible; invoice/date in “Detail nota” |
| Payment | Methods, amount, notes and save/print always visible | Persistent total and checkout action; methods, amount and optional notes in a focused payment sheet |
| History / incoming | Locate submenu; duplicate-workspace prompt can recur | Direct actions; existing workspace reused by default |
| Multiple orders | Duplicate-tab flow | Explicit “Buka pesanan di ruang kerja baru”; original draft controller retained |
| Narrow layout | Dense form/table overflow | Catalogue/order panes and persistent review/checkout controls |

### Interaction counts

One interaction means one activation, field-fill or keyboard command. Scrolling and typing individual characters are not counted. These are source-traced steps and executed QA sequences, not a timed usability study. Start with cashier open; customer/tariff already correct. Hardware scanner input counts as one entry command rather than individual characters.

| Common task | Legacy sequence | Count | Redesigned sequence | Count / tradeoff |
|---|---|---:|---|---|
| Add a visible product without knowing its code | Focus/type search → select result | 2 | Select catalogue row | 1 |
| Add by known barcode | Enter code → Enter | 2 | Enter code → Enter | 2 |
| Narrow to a category | No category control; type query → select | 2 | Category → product | 2; category stays available for subsequent items |
| Change quantity | Edit quantity | 1 | Edit inline quantity | 1 |
| Change UOM | Select unit | 1 | Select inline unit | 1 |
| Apply a price override or discount | Edit always-visible field | 1 | Open “Harga & diskon” → edit field | 2; less frequent options are disclosed on demand |
| Exact cash, excluding item selection | Fill amount → save | 2 | Checkout → Uang pas → save | 3; explicit focused confirmation, no automatic payment default |
| Open payment by keyboard | Find amount field | Unbounded navigation | Alt P focuses amount | 1 |
| Return to search from elsewhere | Locate/focus scanner | 1 plus search effort | Ctrl K | 1 |
| Incoming orders | Find submenu → open queue | 1 activation plus visual search | Pesanan masuk | 1 activation with direct placement |
| Resume existing order from history | Submenu → duplicate prompt → continue | 2 | Context menu → Kasir, without duplicate prompt | 2 including opening the menu; no redundant decision |
| Explicit additional order | Submenu → duplicate prompt → new | 2 | Ruang kerja → additional order → confirm new | 3; intentionally infrequent and explicit |

No claim is made that every task uses fewer clicks. Product selection is faster for visible items; metadata and advanced fields impose less visual load. Payment adds a deliberate step. A user study is still required to measure overall speed and error rates.

## Compatibility decisions

- `cashierWorkspace.js` mounts after `initLegacyLogic()` and `AppRouter.init()`. It moves complete original blocks, not business calculations.
- The original `pj-barcode-input`, its inline event expressions and `tambahItemKeKasirManual()` remain authoritative. Catalogue selection passes the actual item barcode into that same handler. No duplicate scanner/search input remains.
- All nine transaction cells retain their DOM order. `data-barcode`, `data-nama`, `data-satuan`, original row selectors, UOM handlers and calculation events remain unchanged. CSS presents selected cells as order cards; advanced cells remain operable.
- Payment remains a descendant of `#subview-pj-kasir`, even though displayed as an overlay. This preserves the existing draft snapshot's container-input query. Moving payment outside this container would have lost draft values.
- Existing save/print inline attributes remain. A presentation capture binding awaits the same public `simpanFakturJualAction(isCetak)` exactly once and prevents a second activation while pending; it does not approve, calculate or persist a sale itself.
- The menu adapter invokes existing subview/workspace functions. Existing drafts are restored by `selectOpenWorkspaceTab`, not a replacement state store. The explicit additional-workspace action retains the existing duplicate/create dialog.
- Pulled-order customer display is mirrored once from the original submitted hidden value. The hidden customer, tariff and repricing controllers are unchanged. Before/after evidence records the corrected stale label.
- Original combobox descendants, date wrappers, row insertion targets, ID values, API calls and role containers remain. Date wrapper parent/child assumptions and row-cell indexing were reviewed against the frozen relationship inventory.

## Visual evidence

Historical frozen cashier: [1024×768 baseline](../screenshots/fs-pos-tablet.jpg). It is prior QA evidence, not newly claimed physical testing. Final screenshots are under `evidence/after/`. The comparison uses the same three product prices and quantities (10 × 65,000; 2 × 78,000; 1 × 89,000 = Rp895,000). Current QA identifiers, dates, customer and available stock can differ; these differences are not hidden or replaced with prototype data.

The order is unsaved when used for screenshots. Screenshots establish layout only. Actual business-flow evidence is stored separately as before/after SQLite snapshots and regression-result JSON.
