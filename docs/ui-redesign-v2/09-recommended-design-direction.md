# Recommended direction

Recommend **B for cashier and recorder, A for administrator, with C's table discipline for dense master data and document screens**. This is a recommendation, not an approved direction or proof of better task performance.

B most directly serves the core store loop: staff records an order in the aisle, cashier reviews the same items, then completes payment. Catalogue, quantity, unit, customer and total are visibly grouped; the tablet payment action remains in view. The phone review/send action stays within thumb reach. Original schematic materials make the prototype specific, while a text/no-photo production fallback remains essential.

A gives admin a persistent map of the operational modules and separates attention from historical sales. Its sidebar is better suited to seven full modules than B's horizontal navigation. Preserve all modules, subviews and role permissions during adaptation. C contributes useful dense table anatomy and contextual detail without imposing that density on the primary phone flow.

Reference support: [Shopify POS](https://www.shopify.com/pos) and [Odoo workflow](https://www.odoo.com/documentation/19.0/applications/sales/point_of_sale/use.html) support separated selection/transaction regions; [Square redesign](https://squareup.com/us/en/the-bottom-line/inside-square/square-pos-redesign) supports device adaptation; [Carbon tables](https://www.carbondesignsystem.com/building-blocks/core/components/data-table/guidelines) supports operational table structure. See 02 for exact inspected images, limitations and distinctions between observed and inferred behavior.

## Proposed shared foundation

Use one selected token set across roles after approval. A role combination does not mean three unrelated brands. If the combination is approved, use B's warm neutral base and terracotta action emphasis consistently, A's admin composition, B's tablet/phone task layout and C's dense table structure. This combined production target has not yet been built; the three current concepts remain independently reviewable.

Maintain 16px root sizing, visible SVG+text navigation, focus states, right-aligned tabular rupiah, explicit units, separate success/warning/error states and readable touch controls. Keep existing offline behavior authoritative. Reserve the muted draft-assistance slot without building new AI functionality.

## Conditions before implementation

The user chooses the direction after inspecting the selector and the three screen sets. Then resolve the specific composition, palette, catalogue density and phone starting point. Do not translate a selection into a generic CSS repaint. Capture the selected prototype as the visual acceptance reference, including viewport and fixture data.

FS must separately review any change to tariff defaults, customer/queue state synchronization, keyboard shortcuts, alert replacement, authentication defaults, stock rules or internet-lock policy. These are not silently included in visual approval.

## Technical path

Keep the active Vanilla JS/Tailwind/Vite runtime. Introduce scoped semantic classes and a small role-shell layer; adapt templates incrementally while preserving legacy service contracts. Keep Antigravity's foundation repairs and checker as regression inputs. Validate each major screen against its selected prototype and the freeze baseline. See 10 for phase gates and rollback.

**Status: awaiting design choice. Production frontend source is unchanged.**
