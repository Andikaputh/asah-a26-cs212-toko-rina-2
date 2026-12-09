# Design comparison and review guide

Open [concept selector](../../design-lab/index.html) through the local server. Open [visual comparison](../../design-lab/comparison.html) to inspect original FS, Antigravity and all three proposals. This review compares compositions, not just palettes.

| Criterion | A — SaaS Commerce | B — Retail Workspace | C — Enterprise ERP |
|---|---|---|---|
| Admin organization | Persistent sidebar; chart and attention | Horizontal shell; shift and queue first | Compact rail; ledger and context first |
| Cashier selection | Compact illustrated list | Touch product tiles | Dense tabular code/stock/price lookup |
| Cashier transaction | Wider cart pane with clear review | Receipt rail with high emphasis total | Compact document-style transaction pane |
| Phone starting point | Catalogue list | Two-column catalogue tiles | Draft document |
| Information density | Moderate | Lower for selection, stronger targets | High for admin; touch actions remain large |
| Best fit | Owner/admin mixed tasks | Cashier and aisle order entry | Master data and document review |
| Main tradeoff | Sidebar width; list scanning | Product imagery; long module navigation | Training and dense metadata |
| Integration risk | Navigation and DOM reparenting | POS/cart restructuring | Dynamic table and permission scope |

## Recommended review tasks

1. At 1024×768, add 1 cement item, change its quantity, inspect unit and total, open payment and correct insufficient cash. Check whether payment remains visible with many lines.
2. At 390×844, find Pipa PVC, review a draft and simulate LAN disconnect. Send into outbox, reconnect and retry. Confirm the distinction between queued and received.
3. At 1440×900, identify the item below minimum stock, open its details, inspect sales notes and export the demo CSV. Decide whether graph-first (A), shift-first (B) or ledger-first (C) supports daily work.
4. Navigate by keyboard, close a dialog with Escape and check focus return. Inspect product names and rupiah amounts on an actual device under store lighting.

Data: the same initial cart is Rp 895.000 (10 cement + 2 steel + 1 pipe). The same five sales notes total Rp 1.798.000. The study uses fixed demo date 7 December 2026; no metrics represent the actual store.

## Approval options

- Choose A, B or C as the main direction.
- Choose the recommended role combination: A admin, B cashier/recorder, C table density only.
- Request targeted revisions using the actual screenshots (for example B cashier with A phone list). No production work starts from an ambiguous color preference alone.

No staff usability study, live payment, real printer, live sync or full feature regression was performed. Prototype interaction checks are recorded separately from production regression requirements.
