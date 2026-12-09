# Antigravity handover and repository protection

Audit: 7 December 2026. This pack stops at design approval. No production UI implementation, commits, pushes, merges, deployment, stash restoration or cleanup was performed.

## Checkouts and baselines

| Checkout | Branch / baseline | State when inspected |
|---|---|---|
| `E:\Capstone\Capstone-Project-ASAH-Toko-Rina` | `main` @ `60c2a0d92082d0547caf94e105a19da282563861` | Untracked PRODUCT.md, DESIGN.md, docs/ui-redesign/; preserved |
| `E:\Capstone\toko-rina-ui-redesign` | `feat/ui-redesign` @ same commit | 10 tracked frontend files modified; untracked tokens/workspace CSS, checker, product/design/audit artifacts |
| `E:\Capstone\toko-rina-ui-redesign-v2` | new `feat/ui-reference-driven-redesign` @ same commit | New isolated lab and V2 documentation only |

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
