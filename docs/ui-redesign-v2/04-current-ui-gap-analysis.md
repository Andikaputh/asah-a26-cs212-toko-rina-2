# Current UI compared with references and proposals

Evidence: fresh FS and Antigravity screenshots at 1440×900 (admin), 1024×768 (cashier), 390×844 (recorder). Reference mapping is in 03. Comparison-only native alerts are logged; source templates are unchanged. See [browser comparison page](../../design-lab/comparison.html) when served from the lab.

## Structural findings

| Area | Original FS | Antigravity | V2 proposal / reference |
|---|---|---|---|
| Shell | Technical status header, 7-module ribbon, subtoolbar; open-tab bar can add another layer | Same hierarchy with clearer tokens and cleaner header | A sidebar, B horizontal operation shell, C compact module rail; R01/R08/R12 |
| Composition | Dashboard has four equal metric cards and one large chart | Same card/grid/heading/chart composition | A graph + task attention; B shift + incoming queue; C ledger + context |
| Cashier | Form-first grid with invoice/date/customer/tariff/scanner before line items | Same arrangement; readable type increases required space | Catalogue/list/table separated from persistent transaction and total |
| Tablet checkout | At 1024×768 the payment action is below the captured fold | Still below fold; top status wraps into two rows | Fixed-height cart pane with independently scrolling lines; payment visible |
| Density | Small text can be collapsed by legacy root zoom | 16px invariant preserves readability | C keeps row structure compact; B retains larger touch targets |
| Tables | Form text and wide data grids share similar emphasis | Mostly restyled colors and borders | Carbon-informed title, toolbar, header, selection, numeric alignment |
| Forms/dialogs | Placeholders and native dialogs; labels inconsistent | Better login labels and modal semantics | Labeled payment field, inline error, native focus containment in prototype |
| Mobile recorder | Desktop subtoolbar can leak; long form, fixed historical date/name | Role isolation and overflow improved; form content still familiar | A list, B tile catalogue, C draft first; sticky review/send |
| Icons | Mixed emoji and symbols | Main ribbon symbols removed; many other emoji remain | Consistent original SVG line vocabulary + labels; icon-only names |
| Offline/outbox | Pairing and LAN/outbox features exist; terminology is technical | Same network/state behavior | Explicit simulated LAN status and queued vs sent copy; do not rewrite sync behavior |
| Visual identity | iPOS-derived structure with generic product identity | Forest token bridge | Purposeful structural alternatives and building-material fixtures |
| System states | Native alerts and mostly generic empty areas | Prior state machinery preserved | Switchable normal/empty/loading/error examples with recovery |

## Fresh empirical observations

- Both dashboard baselines show the same five synthetic completed transactions totaling Rp 1.798.000; HPP Rp 1.438.400 and profit Rp 359.600 are computed by the old app from the synthetic fixture. V2 deliberately does not invent profit calculations: it presents the same sales ledger and attention items.
- Both cashier screenshots contain 10 sak cement @65.000, 2 btg steel @78.000 and 1 btg pipe @89.000. Total = Rp 895.000. This is the same initial cart used by all concepts. No payment was submitted in old apps.
- Both recorder catalogue captures filter `DEMO` so the same eight material items are visible. The comparison database also retains four original synthetic seed products. Those are not included in the prototype catalogue. Consequently original stock-alert counts can differ (two vs one); they are not evidence of an improved stock calculation.
- Antigravity phone draft still shows 18/11/2026, Andi (Sales), fixed invoice examples and sembako quick picks while authenticated as Doni. These are baseline defects; screenshots and existing handoff agree. Old draft screenshots are empty; V2 draft starts prefilled for design review, clearly labeled demo. Catalogue and cashier are the content-matched comparisons.
- The actual Doni login opens pairing UI automatically. Captured recorder screenshots dismiss the overlay without activating/granting camera permissions. No real Wi-Fi pairing or offline recovery was tested.

## Judgment and limits

Antigravity was a foundation pass with valuable repairs, not a substantial workflow redesign. Its own Phase 2A report describes that scope; the problem is treating the foundation as the final visual result. The strongest evidence is unchanged template structure and matched screenshots, not a subjective objection to green.

V2 is structurally different, but has not been user tested or integrated. All role permissions, tariff defaults, quantities, reports, exports, payment APIs, LAN/outbox semantics and DOM contracts still require implementation review and regression after approval. No speed or feature-parity claim is made.
