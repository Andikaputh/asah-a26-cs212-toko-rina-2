"""Generate the traceable research pack and static review pages, never production files."""
from pathlib import Path
import json, html, zipfile, subprocess
ROOT=Path(__file__).resolve().parents[1]
DOC=ROOT/'docs/ui-redesign-v2'
DOC.mkdir(parents=True,exist_ok=True)
def write(name,text): (DOC/name).write_text(text.strip()+'\n',encoding='utf-8')
def ref(id,title,creator,url,image,local,categories,screen,layout,type_space,components,icons,adapt,avoid,implementation,status='Visually inspected'):
 return dict(id=id,title=title,creator=creator,url=url,image=image,local=local,categories=categories,screen=screen,layout=layout,typography_spacing=type_space,components_interactions=components,iconography=icons,adapt=adapt,do_not_copy=avoid,implementation=implementation,status=status)
refs=[
ref('R01','Shopify POS — counter transaction','Shopify','https://www.shopify.com/pos','https://shopify-assets.shopifycdn.com/b/shopify-brochure2-assets/259f188c22233e48e80c6ef2928321bc.webp?originalWidth=2520&originalHeight=1418&width=1420','shopify-register','A B','Cashier tablet','Narrow icon rail; action grid left; cart and checkout right.','Compact labels and restrained hierarchy; strong bottom checkout. No exact font measurements inferred.','Cart remains distinct from catalogue/action region; customer context at its top. Public visual, not a tested live checkout.','Consistent outlined symbols in rail and action tiles.','Persistent total and customer context; isolate cashier from admin shell.','Branded blue, fashion imagery, unrelated gift-card and marketing actions.','Reposition existing cart and payment nodes together; verify dependent selectors.'),
ref('R02','Changing the smart grid','Shopify','https://help.shopify.com/en/manual/sell-in-person/getting-started/smart-grid','','','B','Cashier catalogue','Documentation describes reusable tiles and pages for frequent products/actions.','Text reference only; no spacing or font claim.','Frequently used operations can be grouped into tiles.','Documentation allows tile icon colors; no visual icon audit here.','Prioritize common store actions; keep labels with icons.','New customization feature outside feature freeze.','Use fixed role-appropriate grouping, not a new tile editor.','Text inspected; not a screenshot reference'),
ref('R03','Editing POS smart grid templates','Shopify','https://help.shopify.com/en/manual/sell-in-person/shopify-pos/customize-pos/smart-grid-management/edit','','','A B','Responsive POS','Documented preview of templates across devices and themes.','No screenshot typography observation.','Preview before rollout; action tiles distinguish tasks from products.','No visual icon observation on this documentation page.','Compare fixed desktop/tablet/mobile prototypes before production rollout.','Shopify device provisioning and permission model.','Use screenshots at three specified viewports as a review gate.','Text inspected; not a screenshot reference'),
ref('R04','POS register and offline workflow','Odoo','https://www.odoo.com/documentation/19.0/applications/sales/point_of_sale/use.html','https://www.odoo.com/documentation/19.0/_images/pos-register.png','odoo-register','B G','Cashier and sync states','Cart/numpad on the left; product categories and tiles on the right.','Dense but regular rectangular controls, separate category bands.','Prominent payment bar; register/orders navigation. Offline behavior read from documentation, not exercised.','Small barcode, menu and register controls alongside readable labels.','Give transaction its own region; label offline/queued states separately.','Clothing catalogue, Odoo purple, assumptions about local stock or bank availability offline.','Keep existing LAN/outbox behavior; any internet-lock policy change needs FS review.'),
ref('R05','Retail inventory management','Lightspeed','https://www.lightspeedhq.com/pos/retail/inventory-management-software/','https://assets.lightspeedhq.com/img/b435bd85-retail_inventory_hero-united_new-en.webp','lightspeed-inventory','D E F','Inventory alerts','Public marketing montage connects stock threshold with ordering; register is small in background.','Large promotional typography; not a reliable table-spacing specification.','Threshold signal suggests next operational action; not a tested inventory UI.','Circular sync/order symbol and alert mark in marketing artwork.','Surface low-stock items next to their next action.','Promotional montage as literal application layout or unverified inventory interactions.','Link stock warning to the existing inventory or purchasing workflow.','Marketing visual inspected; no live app access'),
ref('R06','Retail stock-count interface','Square','https://squareup.com/us/en/point-of-sale/retail','https://images.ctfassets.net/2d5q1td6cyxq/69uGU8UIQFJ2IZE2ND8kCa/2405b1aa5cd04fb9dd2e975a4372b146/PD07349_-_USEN_Retail-Inventory-Desktop.png?fm=avif&q=85&fit=fill&w=1960','square-inventory','D','Stock opname and master data','Item list left, selected item and quantity keypad right.','Readable selected quantity and consistent list divisions.','Selected row is visibly distinct; save draft and next action at top.','Plus/minus and backspace are consistent simple forms.','Maintain selected item context without opening a second full page.','Product photography, branding, or new stock-count business rules.','Use contextual detail panel for admin; preserve stock calculation and posting semantics.'),
ref('R07','Retail phone payment visual','Square','https://squareup.com/us/en/point-of-sale/retail','https://images.ctfassets.net/2d5q1td6cyxq/3HZqwNGZ7KmRLjo0RPX5mL/b399b0b515ebe10e88921becaf1fe9c1/PD07350_-_USEN_SimplifyCheckout-Mobile.png','square-mobile','C G','Phone status and completion','Phone payment screens with single clear completion/amount emphasis.','Large amount, sparse message; no exact typography measurement.','Distinct success confirmation, separate from request-to-pay.','Check mark and contactless/payment symbols.','Distinguish queued, sent, and acknowledged orders in plain Indonesian.','Afterpay, contactless payment, card-network branding or implementation.','Pencatat records orders; it must not appear to accept real card payments.'),
ref('R08','Updated Square POS app','Square','https://squareup.com/us/en/the-bottom-line/inside-square/square-pos-redesign','https://images-cdn2.welcomesoftware.com/Zz0yYmIwN2RmYTZkMmIxMWVlODdmMGJlNjM0YjhmNDRiOQ==?width=584&height=390','square-redesign','A B C','Tablet POS and recorder','Tablet uses catalogue left/cart right; phone uses a single column with bottom navigation.','Compact grid, text-first tiles can work without product photos. Low-resolution public visual limits fine detail.','Role/device adaptation preserves a clear review-sale action.','Bottom labels accompany navigation symbols.','Adapt hierarchy to role and screen instead of shrinking desktop ribbon.','Coffee products, colored abbreviations, exact navigation or proprietary assets.','Use building-material illustrations only in lab; production must work when photos are unavailable.'),
ref('R09','Retail Point Of Sale','David Capó Vallbona','https://www.behance.net/gallery/13617645/Retail-Point-Of-Sale','https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/232b2213617645.562765c238d7b.jpg','behance-modular','B E','Cashier task grouping','Modular customer, product, numpad and ticket areas; inspected framework and blue wireframe images.','Strong rectangular zoning, repeated control grid and right-aligned totals.','Quantity/price input close to transaction; function grid separated from line items.','Many outlined controls with labels; density becomes a tradeoff.','Group controls by operational task; preserve persistent ticket context.','2014 aesthetic, circular numpad, overloaded function grid or blueprint treatment.','Useful structural reference, not evidence of a current shipped UX or modern visual style.'),
ref('R10','POS System — UI/UX Case Study','Sasha Dsouza','https://www.behance.net/gallery/183095543/POS-System-UIUX-Case-Study','https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/943d20183095543.65395b5f01ed4.png','behance-sasha','A C','Role and store-context discovery','Inspected aim/problem/scope board: offline stores and a clothing/textile local context.','Editorial study layout; not a product-screen spacing reference.','Research framing connects UI decisions to store context; product interactions not verified.','Simple line icons for study headings; not a full component system.','Explicitly base decisions on building-material staff and workflows.','Claims about interview results as if they apply to Toko Rina users.','Our UMKM suitability is a design hypothesis; staff validation remains outstanding.','Research board inspected; no product-screen interaction claim'),
ref('R11','QuickDine POS — Community preview','Fadlan Naufal','https://www.figma.com/community/file/1604738049156394574/quickdine-pos','https://s3-figma-hubfile-images-production-cdn-cgi.figma.com/cdn-cgi/image/format=auto,quality=85,width=1600/hub/file/carousel/img/4525eaa6250d0e68dc3dbc0330e8be7efd0d5244/87417a9f1354c00eae5be99c1ee7a914c402f6bd','figma-quickdine','B C','Touch catalogue','Public preview shows product grid with cart at right and category chips above.','Clear price hierarchy; regularly spaced image tiles.','Search before products; category filtering visible; preview is static.','Search/filter controls and labeled categories rather than decorative symbols.','Large product targets and persistent review region for B.','Restaurant table management, food photos or proprietary kit elements.','Build original vanilla HTML/CSS; do not import or duplicate the Figma file.'),
ref('R12','Data table guidelines','IBM Carbon','https://www.carbondesignsystem.com/building-blocks/core/components/data-table/guidelines','https://cdn.carbondesignsystem.com/cxp-prod-payload-cms/datatable-anatomy-1.png','carbon-table','D E F','Admin tables and reports','Title/description, toolbar, column headers, rows, pagination form a coherent hierarchy.','Aligned rows and clear separation; numeric columns can be consistently aligned.','Search/filter/batch actions belong in table toolbar; sorting is documented, not implemented in lab.','Compact utility icons with an explicit primary action.','Consistent headers, right-aligned rupiah, selected-row detail, scoped filters.','IBM brand or React implementation dependency.','Apply anatomy to existing DOM; retain row selection, exports and permission-aware actions.'),
ref('R13','Modal anatomy','IBM Carbon','https://www.carbondesignsystem.com/building-blocks/core/components/modal','https://cdn.carbondesignsystem.com/cxp-prod-payload-cms/modal-usage-anatomy.png','carbon-modal','G','Payment and confirmation dialogs','Header, contained form, separated footer actions and close affordance.','Clear form spacing and restrained text hierarchy.','Cancel and primary action are visibly distinct.','Single consistent close icon.','Native dialog focus containment, Escape, clear cancel and validation.','Full-width paired footer treatment everywhere or unrelated form content.','Use a compatibility wrapper later; replacing legacy alerts is a behavioral change needing FS review.'),
ref('R14','Notification status patterns','IBM Carbon','https://www.carbondesignsystem.com/building-blocks/core/components/notification','https://cdn.carbondesignsystem.com/cxp-prod-payload-cms/1_notification_status_1120.png','carbon-notifications','G','LAN and outbox notifications','Inline information/success/warning/error messages share one consistent structure.','Short title and detail line; icon and text carry status together.','Dismiss control exists; no new assumption about timing or persistence.','Different status glyphs supplement color.','Persistent actionable errors, explicit queued state, nonblocking routine confirmation.','Color-only communication or treating queued as sent.','Prototype uses role=status and inline error; production adapter must preserve error and retry semantics.'),
ref('R15','Text input and text area','IBM Carbon','https://www.carbondesignsystem.com/building-blocks/core/components/text-input','https://cdn.carbondesignsystem.com/cxp-prod-payload-cms/text-input-usage-2.png','carbon-input','G','Operational forms','Visible example uses a labeled settings panel beside work content.','Labels above rectangular fields; grouped controls follow regular spacing.','Single-line and multiline values remain distinguishable.','Sparse utility symbols; input content leads.','Persistent labels and field-specific messages for payment/notes.','Mailing analytics from the example or exact layout/skin.','Do not rely on placeholders as the only labels; link message and invalid state to the field.'),
ref('R16','Lucide icon catalogue','Lucide contributors','https://lucide.dev/icons/','','lucide','H','All roles','Searchable grid of coherent line symbols inspected in browser.','Consistent 24-unit grid with 2px default stroke shown by public controls.','Recognizable common operations and explicit naming.','Outline icons with consistent caps and joins.','One coherent SVG vocabulary and text labels for navigation.','Mixing emoji and filled/stroked systems or assuming a symbol is universally understood.','Lab uses original Lucide-style inline SVG geometry; production can bundle the compatible library after approval.')]
(DOC/'references/source-manifest.json').write_text(json.dumps(refs,indent=2,ensure_ascii=False),encoding='utf-8')
write('02-design-reference-research.md','''# External design research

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
'''+''.join(f'''\n### {r['id']} — {r['title']}

- Creator/product: {r['creator']}.
- Exact page: [{r['title']}]({r['url']}).
- Evidence status: **{r['status']}**.
- Image URL: {('['+r['image']+']('+r['image']+')') if r['image'] else 'No raster image URL claimed; text/live icon catalogue as noted.'}
- Local screenshot: {('[references/'+r['local']+'.jpg](references/'+r['local']+'.jpg)') if r['local'] else 'Not applicable.'}
- Categories / application screen: {r['categories']} / {r['screen']}.
- Layout and IA: {r['layout']}
- Typography and spacing: {r['typography_spacing']}
- Components and interactions: {r['components_interactions']}
- Iconography: {r['iconography']}
- Adapt: {r['adapt']}
- Do not copy: {r['do_not_copy']}
- Implementation: {r['implementation']}
''' for r in refs))
cats={'A':'Overall shell and navigation','B':'Cashier POS and checkout','C':'Mobile order recorder','D':'Inventory and master data','E':'Purchasing and transaction management','F':'Dashboard and reports','G':'Login, dialogs, notifications and system states','H':'Iconography and component systems'}
write('03-reference-matrix.md','# Reference matrix\n\nRead [detailed research](02-design-reference-research.md) and [machine-readable source manifest](references/source-manifest.json) for exact URLs and access limits.\n\n| Category | Topic | Reference IDs | Concrete application |\n|---|---|---|---|\n'+''.join(f"| {k} | {v} | {', '.join(r['id'] for r in refs if k in r['categories'].split())} | { {'A':'Role-specific shell; fixed context','B':'Selection/cart separation; persistent checkout','C':'Single-column recorder; thumb-reachable review','D':'Scoped table toolbar; selected detail; unit visibility','E':'Document ledger and contextual actions; purchasing remains future implementation','F':'Traceable demo ledger and purposeful summary','G':'Labeled forms, focus-contained dialogs, explicit LAN/outbox states','H':'Coherent SVG strokes; accessible names; text labels'}[k]} |\n" for k,v in cats.items())+'''\n## Concept mapping

| Concept | Composition sources | Original design translation | Rejected shortcuts |
|---|---|---|---|
| A | R01, R03, R12–R16 | Persistent sidebar, separated task attention, list catalogue, contextual detail | Generic equal-size metric cards; icon removal |
| B | R04, R08, R09, R11, R14 | Horizontal operational shell, shift/queue composition, large catalogue, persistent receipt, phone tiles | Food/fashion assets; restaurant tables; proprietary visual duplication |
| C | R06, R09, R12–R15 | Compact hierarchy, document-first ledger, tabular lookup, draft-first recorder | Shrinking desktop into phone; making touch actions tiny |

R05 informs the relationship between stock threshold and next action, not exact app styling. R10 informs context discipline, not product styling. R02/R03 support task grouping and review practice. No reference provides evidence that our proposed layouts are faster for Toko Rina staff; that requires observation and testing.
''')
write('01-antigravity-handover-audit.md','''# Antigravity handover and repository protection

Audit: 7 December 2026. This pack stops at design approval. No production UI implementation, commits, pushes, merges, deployment, stash restoration or cleanup was performed.

## Checkouts and baselines

| Checkout | Branch / baseline | State when inspected |
|---|---|---|
| `E:\\Capstone\\Capstone-Project-ASAH-Toko-Rina` | `main` @ `60c2a0d92082d0547caf94e105a19da282563861` | Untracked PRODUCT.md, DESIGN.md, docs/ui-redesign/; preserved |
| `E:\\Capstone\\toko-rina-ui-redesign` | `feat/ui-redesign` @ same commit | 10 tracked frontend files modified; untracked tokens/workspace CSS, checker, product/design/audit artifacts |
| `E:\\Capstone\\toko-rina-ui-redesign-v2` | new `feat/ui-reference-driven-redesign` @ same commit | New isolated lab and V2 documentation only |

Remote: `https://github.com/Andikaputh/asah-a26-cs212-toko-rina-2.git`. No fetch was needed; remote-tracking refs are local observations, not a live claim about GitHub. `60c2a0d` is the freeze baseline identified by the existing freeze audit and merged PR #10; no signed freeze tag or new FS sign-off was found. Original implementation = this commit. Antigravity implementation = this commit **plus its uncommitted tracked and untracked changes**, not a different commit.

Protected local branches: `main`, `feat/frontend` @ `37655ae`, `feat/ui-redesign`, `feat/ae-intent-serving-2026-11-30`. The full branch/ref inventory is in [before evidence](evidence/protected-checkouts-before.json). New V2 branch was added non-destructively via `git worktree add ... -b ... 60c2a0d`.

Protected AE stash: `stash@{0}` on `feat/ae-intent-serving-2026-11-30`, object `d088d6ea209d82926f31e21090ffacc05626936a`. It was inspected by ref only in this run, never popped/applied/dropped. Existing AE implementation, Python environment, backend databases, branches and contributor files in both original checkouts remain outside all edits.

## Existing material read

Read both runtime entry points, package/Vite/Tailwind configuration, existing PRODUCT.md and DESIGN.md in the Antigravity tree, freeze audit, UI/UX audit, Phase 2A implementation report, regression report and open-issues handoff. Located original and Phase 2A screenshot sets under `docs/ui-redesign/`. New comparisons in this pack are fresh browser captures of both actual frontends, not relabeled historical screenshots.

## Previous redesign scope

Tracked changes: index.html; app.js; HeaderBar.js; Modals.js; RibbonNav.js; app.css; KasirStandaloneView.js; LoginModalView.js; PenjualanTab.js; tailwind.config.js. Untracked runtime additions: tokens.css and workspace.css. app.js adds those CSS imports. Major visual diff: app.css removed 406 lines, token bridge added, header/login chrome revised, ribbon emoji removed. Penjualan and standalone cashier templates each changed only one pulsing-dot line. This directly explains why cashier composition remains familiar.

Preserve: semantic light/dark tokens; readable 16px root invariant; avoidance of tablet font collapse; focus rings; accessible login labels/dialog semantics; reduced-motion handling; mobile overflow and role-chrome isolation fixes; DOM-contract inventory and checker. Reassess: broad utility bridging, selector specificity and tablet zoom overrides before structural migration. Restore meaningful navigation icons using a coherent SVG system rather than returning to emoji.

## Current architecture verified

Active runtime: index.html → src/app.js → template renderers + src/services/legacyLogic.js and router.js; Vanilla JS, Tailwind v3 and Vite 5. React dependencies, JSX screens and Vite React plugin exist but do not make main.jsx the shipped entry point. Do not migrate the production application to React. Source contains tightly coupled inline handlers, globals, table selection, dynamic innerHTML, descendant queries, shared role containers and localStorage/network state. Preserving IDs alone is insufficient.

## Evidence and comparison setup

[Original tracked patch](evidence/antigravity-working-tree.patch), [UI snapshot archive](evidence/antigravity-ui-snapshot.zip) and per-file SHA-256 fingerprints preserve the prior redesign as a reproducible comparison. The archive contains UI source and earlier UI docs only; no AE stash, secrets, node_modules or production databases.

Comparison preview serves old source read-only at ports 5181/5182. A **new** SQLite file exists only in this V2 checkout at fullstack/backend/database/pos_tokorina2.sqlite, on backend port 5099. Both old applications use that synthetic database. The test Vite harness pairs these test origins before boot and logs native alerts nonblockingly because the Chrome dialog stalled automation. Authentication, rendering and app calculations otherwise run existing code. This is visual comparison evidence, not proof of complete functional parity. Vite caches are redirected into design-lab/.runtime.

The static concept server at 5190 is separate, has no backend connection, and sets CSP `connect-src 'none'`. Prototype business calculations are demonstrations in memory; frozen production services are never imported.
''')
write('04-current-ui-gap-analysis.md','''# Current UI compared with references and proposals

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
''')
concept_specs=[
('a','05-concept-a-modern-saas.md','Modern SaaS Commerce','A quiet persistent workspace','R01, R03, R12, R13, R14, R15, R16','Blue #285CAA; ink #253242; background #F5F6F8; white #FFFFFF; line #DFE3E8.','218px desktop sidebar, 64px workspace header, task content column. Dashboard separates sales summary, chart, attention and recent ledger. Cashier uses a compact illustrated list next to a wider transaction pane. Phone uses a single-column product list with catalogue/draft tabs.','Readable system sans stack: Inter if locally available, otherwise Segoe UI/Arial. No remote font dependency. 28px dashboard title; 16px section title; 12–14px operational labels; secondary captions 10–12px. 4/8/12/16/24/32px rhythm.','Best overview for administrator; labels reduce discovery effort; list catalogue works when real product photos are unavailable.','Sidebar consumes horizontal room; calmer dashboard shows fewer ledger rows above fold than C; list entry can require more vertical scanning than B tiles.','Reparenting module navigation must preserve dynamic permission filtering and active route state. Wider POS cart is a substantial hierarchy change, not a CSS skin.','Familiar Indonesian module labels, persistent task priority and short copy support occasional admin work. Suitability remains a hypothesis pending staff observation.'),
('b','06-concept-b-retail-workspace.md','Retail Transaction Workspace','A counter and aisle product','R04, R08, R09, R11, R14, R16','Terracotta #A94525; ink #302D27; paper #FFFDF9; sand #EAE0CD; background #F7F3EC.','Horizontal operational header; dashboard pairs a large shift summary with live-looking but explicitly synthetic incoming queue. Cashier pairs a three-column touch catalogue with a persistent receipt rail. Phone uses two-column material tiles, segmented catalogue/draft tabs and bottom review/send bar.','Same offline-safe system sans stack. 35px operational dashboard headline; 23px cashier title; 14px phone product names/prices. Captions are secondary. 44px quantity/category actions; 48px primary payment/send actions.','Strongest task focus for cashier and recorder; visible price/unit/product cues; complete total and payment action stay visible on tablet; warm material identity suits hardware context without borrowing a brand.','Illustrations are lab assets, not verified catalogue photography; production needs a no-image fallback. Horizontal admin navigation scales less well to seven full modules than A. Two-column phone tiles show less metadata than A lists.','Keep primary transaction targets large without hiding existing discounts, returns, tariffs or advanced permission-gated actions. Phone keyboard and low-end WebView performance require real-device checks.','Indonesian action copy, unit labels and a thumb-reachable review step reduce ambiguity. Do not assume all staff identify materials by illustration; test search/barcode and text-only variants.'),
('c','07-concept-c-enterprise-erp.md','Enterprise Retail ERP','A document and control workspace','R06, R09, R12, R13, R14, R15, R16','Teal #225956; masthead #263B3E; background #EDF0F0; line #CFD7D8; warning #9D541B.','Compact masthead and 183px module rail; horizontal operational summary; ledger-first main region with a selected context panel. Cashier uses tabular catalogue lookup and transaction pane. Phone starts in a document draft with line quantities and add-item navigation.','System sans, 25px admin title, 13px base, compact 11–12px table details. Dense admin controls intentionally differ from 44px cashier/mobile targets. 2px corners, restrained flat rules and consistent numeric alignment.','Best for long-lived admin sessions, master data and reviewing documents; high scan density; direct code/unit/stock/price comparison. Draft-first phone supports checking an existing list.','More demanding visual density for occasional users; small desktop secondary captions need scrutiny; catalogue discovery less visual than B. Phone draft-first needs a clear add-item path.','Compact module tree is a prototype information architecture, not a new permission system. Existing forms, table selection, exports and dynamic renderer descendants must remain correct.','Indonesian document terminology and visible units help experienced operators. Less suitable as the sole cashier/phone style without training and device testing.')]
for c,file,title,tag,mapping,palette,composition,typography,advantages,disadvantages,risks,umkm in concept_specs:
 write(file,f'''# Concept {c.upper()} — {title}

**{tag}.** Original design exploration, not a theme applied to the previous layout. Demo screens are implemented in design-lab/lab.js and lab.css, isolated from production.

## Moodboard and reference map

References: {mapping}. See [visual moodboard](../../design-lab/moodboard.html) and [exact reference records](02-design-reference-research.md). Each concept's board combines actual source captures, palette swatches and original composition. References informed task relationships; no brand assets or proprietary component source was copied.

## Rationale and composition

{composition}

## Palette, typography and spacing

{palette}

{typography}

The palette differentiates emphasis, not feature meaning. Warning/success also use icons and text. Currency uses tabular numerals. No gradients, glass panels, decorative motion or random emoji are used. Prototype drawings are original schematic material illustrations and should not be mistaken for actual store product photos.

## Navigation and component behavior

Admin demonstrates Ringkasan, Barang & stok and Kasir. Other modules are explicitly disabled in the lab with an out-of-scope explanation; no production capability is removed. The selected production direction must retain all seven existing module contracts. Cashier has Kasir, Antrean and Nota terakhir. Recorder has Katalog and Draf, customer/tariff context, LAN state and outbox count.

Buttons have hover/focus/disabled states; search and category filtering work locally; product buttons and steppers update the cart; clear-draft requires confirmation. Payment has a labeled cash field, insufficient-cash error, exact-money action, transfer/QRIS informational states and a required Tempo date. Native dialog contains keyboard focus and supports Escape. Success is explicitly a simulation. Scenario selector demonstrates empty/loading/error states, with recovery. Offline demo queues orders in memory and allows retry after toggling connection. No server, printer, bank, authentication or database integration is claimed.

Icon system: consistent inline SVG strokes on a 24-unit grid, matching the line-system research in R16. Navigation icons retain text labels. Icon-only controls have accessible names. Production can use a bundled Lucide-compatible library without adopting React.

## Screens

![Desktop dashboard](screenshots/{c}-dashboard-desktop.jpg)

![Cashier tablet](screenshots/{c}-pos-tablet.jpg)

![Phone recorder](screenshots/{c}-mobile-recorder.jpg)

Desktop: 1440×900. Cashier tablet: 1024×768. Phone: 390×844. Screens are initial-state synthetic fixtures, not screenshots of implemented production behavior. Live routes: `?concept={c}&screen=dashboard`, `?concept={c}&screen=pos`, `?concept={c}&screen=mobile`.

## Tradeoffs and suitability

Advantages: {advantages}

Disadvantages: {disadvantages}

Implementation risks: {risks}

Indonesian UMKM suitability: {umkm}

## Design decision boundary

This concept establishes structural direction. Before production work, confirm the selected composition and role variations. Component adaptation must preserve IDs, event bindings, globals, data attributes, selector scope, dynamic rows, permission gates and state transitions. Any change to business rules or offline/auth behavior requires separate FS review.
''')
write('08-design-comparison.md','''# Design comparison and review guide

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
''')
write('09-recommended-design-direction.md','''# Recommended direction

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
''')
write('10-implementation-and-regression-plan.md','''# Implementation and regression plan — after design approval only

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
''')
write('README.md','''# Toko Rina 2 — UI redesign V2 review pack

**Checkpoint: research, concepts and high-fidelity prototypes; awaiting user design choice.** Production UI is unchanged.

From `E:\\Capstone\\toko-rina-ui-redesign-v2` run:

```powershell
node design-lab/serve.mjs
```

Open [concept selector](http://127.0.0.1:5190/), [reference moodboard](http://127.0.0.1:5190/design-lab/moodboard.html) and [before/proposed comparison](http://127.0.0.1:5190/design-lab/comparison.html). No installation, API or database is required for these prototypes. The server reads only design-lab/ and docs/ on loopback. If already running, just open the link.

| Concept | Desktop admin | Cashier tablet | Phone recorder |
|---|---|---|---|
| A | [Admin](http://127.0.0.1:5190/design-lab/index.html?concept=a&screen=dashboard) | [Cashier](http://127.0.0.1:5190/design-lab/index.html?concept=a&screen=pos) | [Phone](http://127.0.0.1:5190/design-lab/index.html?concept=a&screen=mobile) |
| B | [Admin](http://127.0.0.1:5190/design-lab/index.html?concept=b&screen=dashboard) | [Cashier](http://127.0.0.1:5190/design-lab/index.html?concept=b&screen=pos) | [Phone](http://127.0.0.1:5190/design-lab/index.html?concept=b&screen=mobile) |
| C | [Admin](http://127.0.0.1:5190/design-lab/index.html?concept=c&screen=dashboard) | [Cashier](http://127.0.0.1:5190/design-lab/index.html?concept=c&screen=pos) | [Phone](http://127.0.0.1:5190/design-lab/index.html?concept=c&screen=mobile) |

Primary capture sizes: 1440×900, 1024×768, 390×844. Initial demo cart Rp 895.000; five demo sales Rp 1.798.000. Every page labels data as synthetic. Search, category, quantities, payment validation, queue review, receipt example and LAN/outbox scenarios run in memory only. Reload resets state. No printer, payment provider, real customer, real database, AI or sync service is wired to the lab.

Optional baseline comparison harness (requires the existing local dependency installations): `node design-lab/baseline-preview.mjs`. It serves both old frontends at 5181/5182 with test pairing/nonblocking native-alert instrumentation, and starts a new V2-worktree synthetic backend at 5099. It never serves production data from the earlier checkouts. Do not substitute a store DB. The saved screenshots are sufficient for design review without starting this harness.

Documents 01–10 provide repository audit, exact source research, matrix, gap analysis, concept rationale, tradeoffs, recommendation and future regression plan. Images in references/ are research evidence only. Lab material illustrations and SVG geometry are original. No prior work was discarded or committed.
''')
# Keep the previous uncommitted UI recoverable independently of its working tree.
old=Path('E:/Capstone/toko-rina-ui-redesign')
paths=list((old/'fullstack/frontend/src').rglob('*'))+[old/'fullstack/frontend'/n for n in ['index.html','tailwind.config.js','vite.config.js','postcss.config.js','package.json']]+list((old/'fullstack/frontend/scripts').glob('*'))+list((old/'docs/ui-redesign').rglob('*'))+[old/'PRODUCT.md',old/'DESIGN.md']
with zipfile.ZipFile(DOC/'evidence/antigravity-ui-snapshot.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in paths:
  if p.is_file():z.write(p,p.relative_to(old).as_posix())
# Browser-viewable, locally captured moodboards with exact source links.
def img(name):return f'/docs/ui-redesign-v2/references/{name}.jpg'
boards=''
for c,_,title,tag,mapping,palette,*_ in concept_specs:
 names={'a':['shopify-register','carbon-table','carbon-modal'],'b':['odoo-register','square-redesign','figma-quickdine'],'c':['square-inventory','carbon-table','behance-modular']}[c]
 boards+=f'<section class="direction-board"><div><p class="eyebrow">CONCEPT {c.upper()}</p><h2>{title}</h2><p>{tag}</p><p>{palette}</p><p>Reference map: {mapping}</p><a href="/design-lab/index.html?concept={c}&screen=dashboard">Open concept →</a></div><div class="mood-grid">'+''.join(f'<a href="{html.escape(next(r["url"] for r in refs if r["local"]==n))}"><img src="{img(n)}" alt="{n}"></a>' for n in names)+'</div></section>'
tiles=''.join(f'<article class="mood-tile">'+(f'<a href="{html.escape(r["url"])}"><img src="{img(r["local"])}" alt="{html.escape(r["title"])}"></a>' if r['local'] else '')+f'<h2>{r["id"]} · {html.escape(r["title"])}</h2><p>{html.escape(r["creator"])} · {html.escape(r["status"])}</p><p>{html.escape(r["adapt"])}</p><a href="{html.escape(r["url"])}">Exact source ↗</a></article>' for r in refs)
page=f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Reference moodboard · Toko Rina 2 V2</title><link rel="stylesheet" href="/design-lab/lab.css"></head><body><main class="evidence-page"><header><a href="/">← Design lab</a><a href="/docs/ui-redesign-v2/02-design-reference-research.md">Full observations and limitations</a></header><p class="eyebrow">VISUALLY INSPECTED PUBLIC REFERENCES / 7 DEC 2026</p><h1>Task relationships, before visual styling.</h1><p class="muted">Source captures are evidence for analysis. No proprietary assets are used in production. Text-only references are identified; public visuals are not claims of tested interactions.</p>{boards}<h1>Source evidence</h1><div class="mood-grid">{tiles}</div><p class="muted">Dribbble security challenge; no relevant Mobbin/Page Flows authenticated POS flow inspected. See the research log. No access restriction was bypassed.</p></main></body></html>'
(ROOT/'design-lab/moodboard.html').write_text(page,encoding='utf-8')
sections=''
for title,suffix,old_suffix in [('Admin dashboard · 1440 × 900','dashboard-desktop','dashboard-desktop'),('Cashier · 1024 × 768','pos-tablet','pos-tablet'),('Phone recorder · 390 × 844','mobile-recorder','mobile-catalog')]:
 sections+=f'<section class="comparison-section"><h2>{title}</h2><div class="comparison-grid">'+''.join(f'<article><h2>{label}</h2><img src="/docs/ui-redesign-v2/screenshots/{prefix}-{sf}.jpg" alt="{label} {title}"></article>' for prefix,label,sf in [('fs','Original FS',old_suffix),('antigravity','Antigravity',old_suffix),('b','Concept B (recommended for transaction roles)',suffix)])+'</div><div class="comparison-grid">'+''.join(f'<article><h2>Concept {c.upper()}</h2><a href="/design-lab/index.html?concept={c}&screen={"dashboard" if "dashboard" in suffix else "pos" if "pos" in suffix else "mobile"}"><img src="/docs/ui-redesign-v2/screenshots/{c}-{suffix}.jpg" alt="Concept {c.upper()} {title}"></a></article>' for c in 'abc')+'</div></section>'
(ROOT/'design-lab/comparison.html').write_text(f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Before and proposed · Toko Rina 2 V2</title><link rel="stylesheet" href="/design-lab/lab.css"></head><body><main class="evidence-page"><header><a href="/">← Design lab</a><a href="/docs/ui-redesign-v2/04-current-ui-gap-analysis.md">Comparison method and limitations</a></header><h1>Structure, not just a new palette.</h1><p class="muted">Both old frontends use one new synthetic database. Dashboard total and initial cashier cart match the concepts. Phone catalogues filter the same eight material fixtures; old draft views are empty, proposed draft is prefilled. Native alerts are logged in the comparison harness. No production UI has changed.</p>{sections}</main></body></html>',encoding='utf-8')
print('Generated 10 required documents, README, 16 reference records, moodboard, comparison and prior UI snapshot.')
