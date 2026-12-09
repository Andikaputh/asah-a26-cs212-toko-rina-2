# Concept A — Modern SaaS Commerce

**A quiet persistent workspace.** Original design exploration, not a theme applied to the previous layout. Demo screens are implemented in design-lab/lab.js and lab.css, isolated from production.

## Moodboard and reference map

References: R01, R03, R12, R13, R14, R15, R16. See [visual moodboard](../../design-lab/moodboard.html) and [exact reference records](02-design-reference-research.md). Each concept's board combines actual source captures, palette swatches and original composition. References informed task relationships; no brand assets or proprietary component source was copied.

## Rationale and composition

218px desktop sidebar, 64px workspace header, task content column. Dashboard separates sales summary, chart, attention and recent ledger. Cashier uses a compact illustrated list next to a wider transaction pane. Phone uses a single-column product list with catalogue/draft tabs.

## Palette, typography and spacing

Blue #285CAA; ink #253242; background #F5F6F8; white #FFFFFF; line #DFE3E8.

Readable system sans stack: Inter if locally available, otherwise Segoe UI/Arial. No remote font dependency. 28px dashboard title; 16px section title; 12–14px operational labels; secondary captions 10–12px. 4/8/12/16/24/32px rhythm.

The palette differentiates emphasis, not feature meaning. Warning/success also use icons and text. Currency uses tabular numerals. No gradients, glass panels, decorative motion or random emoji are used. Prototype drawings are original schematic material illustrations and should not be mistaken for actual store product photos.

## Navigation and component behavior

Admin demonstrates Ringkasan, Barang & stok and Kasir. Other modules are explicitly disabled in the lab with an out-of-scope explanation; no production capability is removed. The selected production direction must retain all seven existing module contracts. Cashier has Kasir, Antrean and Nota terakhir. Recorder has Katalog and Draf, customer/tariff context, LAN state and outbox count.

Buttons have hover/focus/disabled states; search and category filtering work locally; product buttons and steppers update the cart; clear-draft requires confirmation. Payment has a labeled cash field, insufficient-cash error, exact-money action, transfer/QRIS informational states and a required Tempo date. Native dialog contains keyboard focus and supports Escape. Success is explicitly a simulation. Scenario selector demonstrates empty/loading/error states, with recovery. Offline demo queues orders in memory and allows retry after toggling connection. No server, printer, bank, authentication or database integration is claimed.

Icon system: consistent inline SVG strokes on a 24-unit grid, matching the line-system research in R16. Navigation icons retain text labels. Icon-only controls have accessible names. Production can use a bundled Lucide-compatible library without adopting React.

## Screens

![Desktop dashboard](screenshots/a-dashboard-desktop.jpg)

![Cashier tablet](screenshots/a-pos-tablet.jpg)

![Phone recorder](screenshots/a-mobile-recorder.jpg)

Desktop: 1440×900. Cashier tablet: 1024×768. Phone: 390×844. Screens are initial-state synthetic fixtures, not screenshots of implemented production behavior. Live routes: `?concept=a&screen=dashboard`, `?concept=a&screen=pos`, `?concept=a&screen=mobile`.

## Tradeoffs and suitability

Advantages: Best overview for administrator; labels reduce discovery effort; list catalogue works when real product photos are unavailable.

Disadvantages: Sidebar consumes horizontal room; calmer dashboard shows fewer ledger rows above fold than C; list entry can require more vertical scanning than B tiles.

Implementation risks: Reparenting module navigation must preserve dynamic permission filtering and active route state. Wider POS cart is a substantial hierarchy change, not a CSS skin.

Indonesian UMKM suitability: Familiar Indonesian module labels, persistent task priority and short copy support occasional admin work. Suitability remains a hypothesis pending staff observation.

## Design decision boundary

This concept establishes structural direction. Before production work, confirm the selected composition and role variations. Component adaptation must preserve IDs, event bindings, globals, data attributes, selector scope, dynamic rows, permission gates and state transitions. Any change to business rules or offline/auth behavior requires separate FS review.
