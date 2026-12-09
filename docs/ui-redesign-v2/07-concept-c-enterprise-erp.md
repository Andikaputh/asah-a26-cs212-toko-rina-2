# Concept C — Enterprise Retail ERP

**A document and control workspace.** Original design exploration, not a theme applied to the previous layout. Demo screens are implemented in design-lab/lab.js and lab.css, isolated from production.

## Moodboard and reference map

References: R06, R09, R12, R13, R14, R15, R16. See [visual moodboard](../../design-lab/moodboard.html) and [exact reference records](02-design-reference-research.md). Each concept's board combines actual source captures, palette swatches and original composition. References informed task relationships; no brand assets or proprietary component source was copied.

## Rationale and composition

Compact masthead and 183px module rail; horizontal operational summary; ledger-first main region with a selected context panel. Cashier uses tabular catalogue lookup and transaction pane. Phone starts in a document draft with line quantities and add-item navigation.

## Palette, typography and spacing

Teal #225956; masthead #263B3E; background #EDF0F0; line #CFD7D8; warning #9D541B.

System sans, 25px admin title, 13px base, compact 11–12px table details. Dense admin controls intentionally differ from 44px cashier/mobile targets. 2px corners, restrained flat rules and consistent numeric alignment.

The palette differentiates emphasis, not feature meaning. Warning/success also use icons and text. Currency uses tabular numerals. No gradients, glass panels, decorative motion or random emoji are used. Prototype drawings are original schematic material illustrations and should not be mistaken for actual store product photos.

## Navigation and component behavior

Admin demonstrates Ringkasan, Barang & stok and Kasir. Other modules are explicitly disabled in the lab with an out-of-scope explanation; no production capability is removed. The selected production direction must retain all seven existing module contracts. Cashier has Kasir, Antrean and Nota terakhir. Recorder has Katalog and Draf, customer/tariff context, LAN state and outbox count.

Buttons have hover/focus/disabled states; search and category filtering work locally; product buttons and steppers update the cart; clear-draft requires confirmation. Payment has a labeled cash field, insufficient-cash error, exact-money action, transfer/QRIS informational states and a required Tempo date. Native dialog contains keyboard focus and supports Escape. Success is explicitly a simulation. Scenario selector demonstrates empty/loading/error states, with recovery. Offline demo queues orders in memory and allows retry after toggling connection. No server, printer, bank, authentication or database integration is claimed.

Icon system: consistent inline SVG strokes on a 24-unit grid, matching the line-system research in R16. Navigation icons retain text labels. Icon-only controls have accessible names. Production can use a bundled Lucide-compatible library without adopting React.

## Screens

![Desktop dashboard](screenshots/c-dashboard-desktop.jpg)

![Cashier tablet](screenshots/c-pos-tablet.jpg)

![Phone recorder](screenshots/c-mobile-recorder.jpg)

Desktop: 1440×900. Cashier tablet: 1024×768. Phone: 390×844. Screens are initial-state synthetic fixtures, not screenshots of implemented production behavior. Live routes: `?concept=c&screen=dashboard`, `?concept=c&screen=pos`, `?concept=c&screen=mobile`.

## Tradeoffs and suitability

Advantages: Best for long-lived admin sessions, master data and reviewing documents; high scan density; direct code/unit/stock/price comparison. Draft-first phone supports checking an existing list.

Disadvantages: More demanding visual density for occasional users; small desktop secondary captions need scrutiny; catalogue discovery less visual than B. Phone draft-first needs a clear add-item path.

Implementation risks: Compact module tree is a prototype information architecture, not a new permission system. Existing forms, table selection, exports and dynamic renderer descendants must remain correct.

Indonesian UMKM suitability: Indonesian document terminology and visible units help experienced operators. Less suitable as the sole cashier/phone style without training and device testing.

## Design decision boundary

This concept establishes structural direction. Before production work, confirm the selected composition and role variations. Component adaptation must preserve IDs, event bindings, globals, data attributes, selector scope, dynamic rows, permission gates and state transitions. Any change to business rules or offline/auth behavior requires separate FS review.
