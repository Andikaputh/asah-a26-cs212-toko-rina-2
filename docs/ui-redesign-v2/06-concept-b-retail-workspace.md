# Concept B — Retail Transaction Workspace

**A counter and aisle product.** Original design exploration, not a theme applied to the previous layout. Demo screens are implemented in design-lab/lab.js and lab.css, isolated from production.

## Moodboard and reference map

References: R04, R08, R09, R11, R14, R16. See [visual moodboard](../../design-lab/moodboard.html) and [exact reference records](02-design-reference-research.md). Each concept's board combines actual source captures, palette swatches and original composition. References informed task relationships; no brand assets or proprietary component source was copied.

## Rationale and composition

Horizontal operational header; dashboard pairs a large shift summary with live-looking but explicitly synthetic incoming queue. Cashier pairs a three-column touch catalogue with a persistent receipt rail. Phone uses two-column material tiles, segmented catalogue/draft tabs and bottom review/send bar.

## Palette, typography and spacing

Terracotta #A94525; ink #302D27; paper #FFFDF9; sand #EAE0CD; background #F7F3EC.

Same offline-safe system sans stack. 35px operational dashboard headline; 23px cashier title; 14px phone product names/prices. Captions are secondary. 44px quantity/category actions; 48px primary payment/send actions.

The palette differentiates emphasis, not feature meaning. Warning/success also use icons and text. Currency uses tabular numerals. No gradients, glass panels, decorative motion or random emoji are used. Prototype drawings are original schematic material illustrations and should not be mistaken for actual store product photos.

## Navigation and component behavior

Admin demonstrates Ringkasan, Barang & stok and Kasir. Other modules are explicitly disabled in the lab with an out-of-scope explanation; no production capability is removed. The selected production direction must retain all seven existing module contracts. Cashier has Kasir, Antrean and Nota terakhir. Recorder has Katalog and Draf, customer/tariff context, LAN state and outbox count.

Buttons have hover/focus/disabled states; search and category filtering work locally; product buttons and steppers update the cart; clear-draft requires confirmation. Payment has a labeled cash field, insufficient-cash error, exact-money action, transfer/QRIS informational states and a required Tempo date. Native dialog contains keyboard focus and supports Escape. Success is explicitly a simulation. Scenario selector demonstrates empty/loading/error states, with recovery. Offline demo queues orders in memory and allows retry after toggling connection. No server, printer, bank, authentication or database integration is claimed.

Icon system: consistent inline SVG strokes on a 24-unit grid, matching the line-system research in R16. Navigation icons retain text labels. Icon-only controls have accessible names. Production can use a bundled Lucide-compatible library without adopting React.

## Screens

![Desktop dashboard](screenshots/b-dashboard-desktop.jpg)

![Cashier tablet](screenshots/b-pos-tablet.jpg)

![Phone recorder](screenshots/b-mobile-recorder.jpg)

Desktop: 1440×900. Cashier tablet: 1024×768. Phone: 390×844. Screens are initial-state synthetic fixtures, not screenshots of implemented production behavior. Live routes: `?concept=b&screen=dashboard`, `?concept=b&screen=pos`, `?concept=b&screen=mobile`.

## Tradeoffs and suitability

Advantages: Strongest task focus for cashier and recorder; visible price/unit/product cues; complete total and payment action stay visible on tablet; warm material identity suits hardware context without borrowing a brand.

Disadvantages: Illustrations are lab assets, not verified catalogue photography; production needs a no-image fallback. Horizontal admin navigation scales less well to seven full modules than A. Two-column phone tiles show less metadata than A lists.

Implementation risks: Keep primary transaction targets large without hiding existing discounts, returns, tariffs or advanced permission-gated actions. Phone keyboard and low-end WebView performance require real-device checks.

Indonesian UMKM suitability: Indonesian action copy, unit labels and a thumb-reachable review step reduce ambiguity. Do not assume all staff identify materials by illustration; test search/barcode and text-only variants.

## Design decision boundary

This concept establishes structural direction. Before production work, confirm the selected composition and role variations. Component adaptation must preserve IDs, event bindings, globals, data attributes, selector scope, dynamic rows, permission gates and state transitions. Any change to business rules or offline/auth behavior requires separate FS review.
