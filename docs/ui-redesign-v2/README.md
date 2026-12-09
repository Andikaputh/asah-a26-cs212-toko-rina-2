# Toko Rina 2 — UI redesign V2 review pack

**Concept A approved for every role on 9 December 2026. Production implementation is underway in this isolated worktree.** See [implementation status and evidence](implementation/README.md). The cashier UX was restructured following the course correction; its release gate remains blocked by confirmed baseline defects. The research pack below is preserved as history.

Latest: [review blockers corrected and validated](implementation/09-review-blockers-and-validation.md). **Restricted visual review on disposable data only:** confirmed backend authorization P0 still blocks unrestricted team testing.

From `E:\Capstone\toko-rina-ui-redesign-v2` run:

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
