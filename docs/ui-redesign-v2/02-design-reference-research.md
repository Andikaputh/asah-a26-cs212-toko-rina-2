# External design research

Research date: 7 December 2026 (Asia/Jakarta). Method: search actual public pages, open individual references, inspect rendered screenshots with browser tools, and record image URLs from page DOM. This was completed before creating the concept application. No accounts, paid libraries, source-code downloads, or proprietary assets were imported into production.

16 selected reference records follow. 14 include inspected visuals (13 captured product/component/research visuals plus the live icon catalogue); 2 are text-only documentation references. R02/R03 are documentary references, not screenshots. R05 is marketing artwork, R10 is a research board, and R07 is a payment-status visual; they are not evidence of tested retail interactions. Counts describe records and screen focuses, not 16 distinct products. Quality and relevance took precedence over collecting 25 shots.

The same Square page contributes two distinct visual focuses (stock count and phone payment). These are explicitly recorded rather than represented as separate products. All visual observations below are qualitative. Browser inspection did not establish exact original font sizes, spacing tokens, usability results, conversion rates, or production accessibility.

## Source access and limitations

- Dribbble: opened individual Ronas IT [Retail POS](https://dribbble.com/shots/27083535-Retail-POS-Web-UI-UX-Design) and Ilias Miah/Confidency [Inventory dashboard](https://dribbble.com/shots/26467009-Be-Confidency-POS-Inventory-Management-Dashboard-UI) through search/open. Page text was available, but the visual browser presented a human-verification challenge. No challenge was solved, no visual observations attributed to these shots, and neither is a selected visual source. The first image link in web extraction was an announcement banner, not the shot; it was rejected.
- Behance: text browser extraction failed on both individual pages; the visual browser loaded the public images successfully. R09 and R10 record exactly what was inspected.
- Figma Community: text extraction failed; browser loaded QuickDine's public carousel. No login, file duplication or editing was attempted.
- Mobbin [public portal](https://mobbin.com/) and Page Flows [public portal](https://pageflows.com/) were inspected. No relevant authenticated POS flow was available in this session. These portals are not counted as inspected retail flows; no layout observations were invented for unavailable material.
- Shopify, Square and Lightspeed: public product/marketing visuals plus official help documentation. No private merchant accounts or live payments were accessed.
- Odoo: actual register screenshot and workflow documentation inspected. Further rapid documentation requests encountered rate limiting; no bypass was attempted.
- Impeccable: searched installed host skill roots, plugin cache and available command paths. No actual Impeccable SKILL.md or command was available. Earlier audit reports mention v4.12.0 but are historical evidence, not proof it is installed today. Manual research, hierarchy critique, accessibility checks, responsive screenshots and contract preservation replace it for this study.

## Synthesis before prototyping

1. Transaction focus: Shopify/Odoo/Square and QuickDine all expose a stable relationship between selection and transaction, although cart side and density differ. Use a persistent total and action on tablet; do not copy a particular brand.
2. Role separation: Square's phone/tablet visual shows device adaptation. Toko Rina's recorder should start from order tasks, while admin needs persistent module context.
3. Operational density: Carbon's table anatomy and Square's stock-count view support a readable list with scoped controls and selected-item context. Dense screens need structured hierarchy, not just smaller text.
4. Status specificity: queued, sent and received are different events. Odoo workflow and Carbon notifications support making the distinction visible. Existing application outbox and LAN contracts remain authoritative.
5. Local suitability is a hypothesis: use Indonesian retail terms, rupiah, units, touch targets and material examples. No Toko Rina staff interviews or usability study was performed in this session.

## Detailed reference records

### R01 — Shopify POS — counter transaction

- Creator/product: Shopify.
- Exact page: [Shopify POS — counter transaction](https://www.shopify.com/pos).
- Evidence status: **Visually inspected**.
- Image URL: [https://shopify-assets.shopifycdn.com/b/shopify-brochure2-assets/259f188c22233e48e80c6ef2928321bc.webp?originalWidth=2520&originalHeight=1418&width=1420](https://shopify-assets.shopifycdn.com/b/shopify-brochure2-assets/259f188c22233e48e80c6ef2928321bc.webp?originalWidth=2520&originalHeight=1418&width=1420)
- Local screenshot: [references/shopify-register.jpg](references/shopify-register.jpg)
- Categories / application screen: A B / Cashier tablet.
- Layout and IA: Narrow icon rail; action grid left; cart and checkout right.
- Typography and spacing: Compact labels and restrained hierarchy; strong bottom checkout. No exact font measurements inferred.
- Components and interactions: Cart remains distinct from catalogue/action region; customer context at its top. Public visual, not a tested live checkout.
- Iconography: Consistent outlined symbols in rail and action tiles.
- Adapt: Persistent total and customer context; isolate cashier from admin shell.
- Do not copy: Branded blue, fashion imagery, unrelated gift-card and marketing actions.
- Implementation: Reposition existing cart and payment nodes together; verify dependent selectors.

### R02 — Changing the smart grid

- Creator/product: Shopify.
- Exact page: [Changing the smart grid](https://help.shopify.com/en/manual/sell-in-person/getting-started/smart-grid).
- Evidence status: **Text inspected; not a screenshot reference**.
- Image URL: No raster image URL claimed; text/live icon catalogue as noted.
- Local screenshot: Not applicable.
- Categories / application screen: B / Cashier catalogue.
- Layout and IA: Documentation describes reusable tiles and pages for frequent products/actions.
- Typography and spacing: Text reference only; no spacing or font claim.
- Components and interactions: Frequently used operations can be grouped into tiles.
- Iconography: Documentation allows tile icon colors; no visual icon audit here.
- Adapt: Prioritize common store actions; keep labels with icons.
- Do not copy: New customization feature outside feature freeze.
- Implementation: Use fixed role-appropriate grouping, not a new tile editor.

### R03 — Editing POS smart grid templates

- Creator/product: Shopify.
- Exact page: [Editing POS smart grid templates](https://help.shopify.com/en/manual/sell-in-person/shopify-pos/customize-pos/smart-grid-management/edit).
- Evidence status: **Text inspected; not a screenshot reference**.
- Image URL: No raster image URL claimed; text/live icon catalogue as noted.
- Local screenshot: Not applicable.
- Categories / application screen: A B / Responsive POS.
- Layout and IA: Documented preview of templates across devices and themes.
- Typography and spacing: No screenshot typography observation.
- Components and interactions: Preview before rollout; action tiles distinguish tasks from products.
- Iconography: No visual icon observation on this documentation page.
- Adapt: Compare fixed desktop/tablet/mobile prototypes before production rollout.
- Do not copy: Shopify device provisioning and permission model.
- Implementation: Use screenshots at three specified viewports as a review gate.

### R04 — POS register and offline workflow

- Creator/product: Odoo.
- Exact page: [POS register and offline workflow](https://www.odoo.com/documentation/19.0/applications/sales/point_of_sale/use.html).
- Evidence status: **Visually inspected**.
- Image URL: [https://www.odoo.com/documentation/19.0/_images/pos-register.png](https://www.odoo.com/documentation/19.0/_images/pos-register.png)
- Local screenshot: [references/odoo-register.jpg](references/odoo-register.jpg)
- Categories / application screen: B G / Cashier and sync states.
- Layout and IA: Cart/numpad on the left; product categories and tiles on the right.
- Typography and spacing: Dense but regular rectangular controls, separate category bands.
- Components and interactions: Prominent payment bar; register/orders navigation. Offline behavior read from documentation, not exercised.
- Iconography: Small barcode, menu and register controls alongside readable labels.
- Adapt: Give transaction its own region; label offline/queued states separately.
- Do not copy: Clothing catalogue, Odoo purple, assumptions about local stock or bank availability offline.
- Implementation: Keep existing LAN/outbox behavior; any internet-lock policy change needs FS review.

### R05 — Retail inventory management

- Creator/product: Lightspeed.
- Exact page: [Retail inventory management](https://www.lightspeedhq.com/pos/retail/inventory-management-software/).
- Evidence status: **Marketing visual inspected; no live app access**.
- Image URL: [https://assets.lightspeedhq.com/img/b435bd85-retail_inventory_hero-united_new-en.webp](https://assets.lightspeedhq.com/img/b435bd85-retail_inventory_hero-united_new-en.webp)
- Local screenshot: [references/lightspeed-inventory.jpg](references/lightspeed-inventory.jpg)
- Categories / application screen: D E F / Inventory alerts.
- Layout and IA: Public marketing montage connects stock threshold with ordering; register is small in background.
- Typography and spacing: Large promotional typography; not a reliable table-spacing specification.
- Components and interactions: Threshold signal suggests next operational action; not a tested inventory UI.
- Iconography: Circular sync/order symbol and alert mark in marketing artwork.
- Adapt: Surface low-stock items next to their next action.
- Do not copy: Promotional montage as literal application layout or unverified inventory interactions.
- Implementation: Link stock warning to the existing inventory or purchasing workflow.

### R06 — Retail stock-count interface

- Creator/product: Square.
- Exact page: [Retail stock-count interface](https://squareup.com/us/en/point-of-sale/retail).
- Evidence status: **Visually inspected**.
- Image URL: [https://images.ctfassets.net/2d5q1td6cyxq/69uGU8UIQFJ2IZE2ND8kCa/2405b1aa5cd04fb9dd2e975a4372b146/PD07349_-_USEN_Retail-Inventory-Desktop.png?fm=avif&q=85&fit=fill&w=1960](https://images.ctfassets.net/2d5q1td6cyxq/69uGU8UIQFJ2IZE2ND8kCa/2405b1aa5cd04fb9dd2e975a4372b146/PD07349_-_USEN_Retail-Inventory-Desktop.png?fm=avif&q=85&fit=fill&w=1960)
- Local screenshot: [references/square-inventory.jpg](references/square-inventory.jpg)
- Categories / application screen: D / Stock opname and master data.
- Layout and IA: Item list left, selected item and quantity keypad right.
- Typography and spacing: Readable selected quantity and consistent list divisions.
- Components and interactions: Selected row is visibly distinct; save draft and next action at top.
- Iconography: Plus/minus and backspace are consistent simple forms.
- Adapt: Maintain selected item context without opening a second full page.
- Do not copy: Product photography, branding, or new stock-count business rules.
- Implementation: Use contextual detail panel for admin; preserve stock calculation and posting semantics.

### R07 — Retail phone payment visual

- Creator/product: Square.
- Exact page: [Retail phone payment visual](https://squareup.com/us/en/point-of-sale/retail).
- Evidence status: **Visually inspected**.
- Image URL: [https://images.ctfassets.net/2d5q1td6cyxq/3HZqwNGZ7KmRLjo0RPX5mL/b399b0b515ebe10e88921becaf1fe9c1/PD07350_-_USEN_SimplifyCheckout-Mobile.png](https://images.ctfassets.net/2d5q1td6cyxq/3HZqwNGZ7KmRLjo0RPX5mL/b399b0b515ebe10e88921becaf1fe9c1/PD07350_-_USEN_SimplifyCheckout-Mobile.png)
- Local screenshot: [references/square-mobile.jpg](references/square-mobile.jpg)
- Categories / application screen: C G / Phone status and completion.
- Layout and IA: Phone payment screens with single clear completion/amount emphasis.
- Typography and spacing: Large amount, sparse message; no exact typography measurement.
- Components and interactions: Distinct success confirmation, separate from request-to-pay.
- Iconography: Check mark and contactless/payment symbols.
- Adapt: Distinguish queued, sent, and acknowledged orders in plain Indonesian.
- Do not copy: Afterpay, contactless payment, card-network branding or implementation.
- Implementation: Pencatat records orders; it must not appear to accept real card payments.

### R08 — Updated Square POS app

- Creator/product: Square.
- Exact page: [Updated Square POS app](https://squareup.com/us/en/the-bottom-line/inside-square/square-pos-redesign).
- Evidence status: **Visually inspected**.
- Image URL: [https://images-cdn2.welcomesoftware.com/Zz0yYmIwN2RmYTZkMmIxMWVlODdmMGJlNjM0YjhmNDRiOQ==?width=584&height=390](https://images-cdn2.welcomesoftware.com/Zz0yYmIwN2RmYTZkMmIxMWVlODdmMGJlNjM0YjhmNDRiOQ==?width=584&height=390)
- Local screenshot: [references/square-redesign.jpg](references/square-redesign.jpg)
- Categories / application screen: A B C / Tablet POS and recorder.
- Layout and IA: Tablet uses catalogue left/cart right; phone uses a single column with bottom navigation.
- Typography and spacing: Compact grid, text-first tiles can work without product photos. Low-resolution public visual limits fine detail.
- Components and interactions: Role/device adaptation preserves a clear review-sale action.
- Iconography: Bottom labels accompany navigation symbols.
- Adapt: Adapt hierarchy to role and screen instead of shrinking desktop ribbon.
- Do not copy: Coffee products, colored abbreviations, exact navigation or proprietary assets.
- Implementation: Use building-material illustrations only in lab; production must work when photos are unavailable.

### R09 — Retail Point Of Sale

- Creator/product: David Capó Vallbona.
- Exact page: [Retail Point Of Sale](https://www.behance.net/gallery/13617645/Retail-Point-Of-Sale).
- Evidence status: **Visually inspected**.
- Image URL: [https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/232b2213617645.562765c238d7b.jpg](https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/232b2213617645.562765c238d7b.jpg)
- Local screenshot: [references/behance-modular.jpg](references/behance-modular.jpg)
- Categories / application screen: B E / Cashier task grouping.
- Layout and IA: Modular customer, product, numpad and ticket areas; inspected framework and blue wireframe images.
- Typography and spacing: Strong rectangular zoning, repeated control grid and right-aligned totals.
- Components and interactions: Quantity/price input close to transaction; function grid separated from line items.
- Iconography: Many outlined controls with labels; density becomes a tradeoff.
- Adapt: Group controls by operational task; preserve persistent ticket context.
- Do not copy: 2014 aesthetic, circular numpad, overloaded function grid or blueprint treatment.
- Implementation: Useful structural reference, not evidence of a current shipped UX or modern visual style.

### R10 — POS System — UI/UX Case Study

- Creator/product: Sasha Dsouza.
- Exact page: [POS System — UI/UX Case Study](https://www.behance.net/gallery/183095543/POS-System-UIUX-Case-Study).
- Evidence status: **Research board inspected; no product-screen interaction claim**.
- Image URL: [https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/943d20183095543.65395b5f01ed4.png](https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/943d20183095543.65395b5f01ed4.png)
- Local screenshot: [references/behance-sasha.jpg](references/behance-sasha.jpg)
- Categories / application screen: A C / Role and store-context discovery.
- Layout and IA: Inspected aim/problem/scope board: offline stores and a clothing/textile local context.
- Typography and spacing: Editorial study layout; not a product-screen spacing reference.
- Components and interactions: Research framing connects UI decisions to store context; product interactions not verified.
- Iconography: Simple line icons for study headings; not a full component system.
- Adapt: Explicitly base decisions on building-material staff and workflows.
- Do not copy: Claims about interview results as if they apply to Toko Rina users.
- Implementation: Our UMKM suitability is a design hypothesis; staff validation remains outstanding.

### R11 — QuickDine POS — Community preview

- Creator/product: Fadlan Naufal.
- Exact page: [QuickDine POS — Community preview](https://www.figma.com/community/file/1604738049156394574/quickdine-pos).
- Evidence status: **Visually inspected**.
- Image URL: [https://s3-figma-hubfile-images-production-cdn-cgi.figma.com/cdn-cgi/image/format=auto,quality=85,width=1600/hub/file/carousel/img/4525eaa6250d0e68dc3dbc0330e8be7efd0d5244/87417a9f1354c00eae5be99c1ee7a914c402f6bd](https://s3-figma-hubfile-images-production-cdn-cgi.figma.com/cdn-cgi/image/format=auto,quality=85,width=1600/hub/file/carousel/img/4525eaa6250d0e68dc3dbc0330e8be7efd0d5244/87417a9f1354c00eae5be99c1ee7a914c402f6bd)
- Local screenshot: [references/figma-quickdine.jpg](references/figma-quickdine.jpg)
- Categories / application screen: B C / Touch catalogue.
- Layout and IA: Public preview shows product grid with cart at right and category chips above.
- Typography and spacing: Clear price hierarchy; regularly spaced image tiles.
- Components and interactions: Search before products; category filtering visible; preview is static.
- Iconography: Search/filter controls and labeled categories rather than decorative symbols.
- Adapt: Large product targets and persistent review region for B.
- Do not copy: Restaurant table management, food photos or proprietary kit elements.
- Implementation: Build original vanilla HTML/CSS; do not import or duplicate the Figma file.

### R12 — Data table guidelines

- Creator/product: IBM Carbon.
- Exact page: [Data table guidelines](https://www.carbondesignsystem.com/building-blocks/core/components/data-table/guidelines).
- Evidence status: **Visually inspected**.
- Image URL: [https://cdn.carbondesignsystem.com/cxp-prod-payload-cms/datatable-anatomy-1.png](https://cdn.carbondesignsystem.com/cxp-prod-payload-cms/datatable-anatomy-1.png)
- Local screenshot: [references/carbon-table.jpg](references/carbon-table.jpg)
- Categories / application screen: D E F / Admin tables and reports.
- Layout and IA: Title/description, toolbar, column headers, rows, pagination form a coherent hierarchy.
- Typography and spacing: Aligned rows and clear separation; numeric columns can be consistently aligned.
- Components and interactions: Search/filter/batch actions belong in table toolbar; sorting is documented, not implemented in lab.
- Iconography: Compact utility icons with an explicit primary action.
- Adapt: Consistent headers, right-aligned rupiah, selected-row detail, scoped filters.
- Do not copy: IBM brand or React implementation dependency.
- Implementation: Apply anatomy to existing DOM; retain row selection, exports and permission-aware actions.

### R13 — Modal anatomy

- Creator/product: IBM Carbon.
- Exact page: [Modal anatomy](https://www.carbondesignsystem.com/building-blocks/core/components/modal).
- Evidence status: **Visually inspected**.
- Image URL: [https://cdn.carbondesignsystem.com/cxp-prod-payload-cms/modal-usage-anatomy.png](https://cdn.carbondesignsystem.com/cxp-prod-payload-cms/modal-usage-anatomy.png)
- Local screenshot: [references/carbon-modal.jpg](references/carbon-modal.jpg)
- Categories / application screen: G / Payment and confirmation dialogs.
- Layout and IA: Header, contained form, separated footer actions and close affordance.
- Typography and spacing: Clear form spacing and restrained text hierarchy.
- Components and interactions: Cancel and primary action are visibly distinct.
- Iconography: Single consistent close icon.
- Adapt: Native dialog focus containment, Escape, clear cancel and validation.
- Do not copy: Full-width paired footer treatment everywhere or unrelated form content.
- Implementation: Use a compatibility wrapper later; replacing legacy alerts is a behavioral change needing FS review.

### R14 — Notification status patterns

- Creator/product: IBM Carbon.
- Exact page: [Notification status patterns](https://www.carbondesignsystem.com/building-blocks/core/components/notification).
- Evidence status: **Visually inspected**.
- Image URL: [https://cdn.carbondesignsystem.com/cxp-prod-payload-cms/1_notification_status_1120.png](https://cdn.carbondesignsystem.com/cxp-prod-payload-cms/1_notification_status_1120.png)
- Local screenshot: [references/carbon-notifications.jpg](references/carbon-notifications.jpg)
- Categories / application screen: G / LAN and outbox notifications.
- Layout and IA: Inline information/success/warning/error messages share one consistent structure.
- Typography and spacing: Short title and detail line; icon and text carry status together.
- Components and interactions: Dismiss control exists; no new assumption about timing or persistence.
- Iconography: Different status glyphs supplement color.
- Adapt: Persistent actionable errors, explicit queued state, nonblocking routine confirmation.
- Do not copy: Color-only communication or treating queued as sent.
- Implementation: Prototype uses role=status and inline error; production adapter must preserve error and retry semantics.

### R15 — Text input and text area

- Creator/product: IBM Carbon.
- Exact page: [Text input and text area](https://www.carbondesignsystem.com/building-blocks/core/components/text-input).
- Evidence status: **Visually inspected**.
- Image URL: [https://cdn.carbondesignsystem.com/cxp-prod-payload-cms/text-input-usage-2.png](https://cdn.carbondesignsystem.com/cxp-prod-payload-cms/text-input-usage-2.png)
- Local screenshot: [references/carbon-input.jpg](references/carbon-input.jpg)
- Categories / application screen: G / Operational forms.
- Layout and IA: Visible example uses a labeled settings panel beside work content.
- Typography and spacing: Labels above rectangular fields; grouped controls follow regular spacing.
- Components and interactions: Single-line and multiline values remain distinguishable.
- Iconography: Sparse utility symbols; input content leads.
- Adapt: Persistent labels and field-specific messages for payment/notes.
- Do not copy: Mailing analytics from the example or exact layout/skin.
- Implementation: Do not rely on placeholders as the only labels; link message and invalid state to the field.

### R16 — Lucide icon catalogue

- Creator/product: Lucide contributors.
- Exact page: [Lucide icon catalogue](https://lucide.dev/icons/).
- Evidence status: **Visually inspected**.
- Image URL: No raster image URL claimed; text/live icon catalogue as noted.
- Local screenshot: [references/lucide.jpg](references/lucide.jpg)
- Categories / application screen: H / All roles.
- Layout and IA: Searchable grid of coherent line symbols inspected in browser.
- Typography and spacing: Consistent 24-unit grid with 2px default stroke shown by public controls.
- Components and interactions: Recognizable common operations and explicit naming.
- Iconography: Outline icons with consistent caps and joins.
- Adapt: One coherent SVG vocabulary and text labels for navigation.
- Do not copy: Mixing emoji and filled/stroked systems or assuming a symbol is universally understood.
- Implementation: Lab uses original Lucide-style inline SVG geometry; production can bundle the compatible library after approval.
