# Reference matrix

Read [detailed research](02-design-reference-research.md) and [machine-readable source manifest](references/source-manifest.json) for exact URLs and access limits.

| Category | Topic | Reference IDs | Concrete application |
|---|---|---|---|
| A | Overall shell and navigation | R01, R03, R08, R10 | Role-specific shell; fixed context |
| B | Cashier POS and checkout | R01, R02, R03, R04, R08, R09, R11 | Selection/cart separation; persistent checkout |
| C | Mobile order recorder | R07, R08, R10, R11 | Single-column recorder; thumb-reachable review |
| D | Inventory and master data | R05, R06, R12 | Scoped table toolbar; selected detail; unit visibility |
| E | Purchasing and transaction management | R05, R09, R12 | Document ledger and contextual actions; purchasing remains future implementation |
| F | Dashboard and reports | R05, R12 | Traceable demo ledger and purposeful summary |
| G | Login, dialogs, notifications and system states | R04, R07, R13, R14, R15 | Labeled forms, focus-contained dialogs, explicit LAN/outbox states |
| H | Iconography and component systems | R16 | Coherent SVG strokes; accessible names; text labels |

## Concept mapping

| Concept | Composition sources | Original design translation | Rejected shortcuts |
|---|---|---|---|
| A | R01, R03, R12–R16 | Persistent sidebar, separated task attention, list catalogue, contextual detail | Generic equal-size metric cards; icon removal |
| B | R04, R08, R09, R11, R14 | Horizontal operational shell, shift/queue composition, large catalogue, persistent receipt, phone tiles | Food/fashion assets; restaurant tables; proprietary visual duplication |
| C | R06, R09, R12–R15 | Compact hierarchy, document-first ledger, tabular lookup, draft-first recorder | Shrinking desktop into phone; making touch actions tiny |

R05 informs the relationship between stock threshold and next action, not exact app styling. R10 informs context discipline, not product styling. R02/R03 support task grouping and review practice. No reference provides evidence that our proposed layouts are faster for Toko Rina staff; that requires observation and testing.
