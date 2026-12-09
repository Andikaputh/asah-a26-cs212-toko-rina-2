# Verification results — 7 December 2026

## Prototype browser checks

**PASS — 36 layout combinations.** Three concepts × four screens (dashboard, POS, mobile recorder, inventory) × three sizes (1440×900, 1024×768, 390×844). Actual browser geometry: no page-level horizontal overflow, one h1 per screen, zero visible unnamed buttons. Table/category scrolling is local to its region. The payment CTA remains within the 1024×768 viewport for all three concepts. Evidence: [responsive-checks.json](responsive-checks.json).

**PASS — local interaction checks for A, B and C.** Search narrows to Pipa; category narrows to Semen; quantity addition changes total from Rp895.000 to Rp960.000, decrement restores it; insufficient cash yields inline error; Rp900.000 yields Rp5.000 change; exact-money and simulated success work; Escape dismisses dialog; second queue order loads Rp330.000; clearing cart disables payment. Phone checks: offline send queues one draft; retry while offline stays queued; simulated reconnect/retry clears outbox; error scenario recovers to eight products. Shared Tempo date validation/completion and inventory low-stock filter/selected detail also passed. A final queue check confirms both the Rp330.000 total and Bapak Arif customer context remain correct in A, B and C. Evidence: [interaction-checks.json](interaction-checks.json).

These are in-memory simulations. They do not exercise production stock, authentication, payment, printer, real WebSocket delivery, outbox persistence or idempotency. Reload resets prototype state by design. Transfer/QRIS branches are informational demonstrations, not provider integrations. The loading scenario is a static specimen, not an asynchronous loader. No actual staff usability testing, screen-reader certification or real-device validation was performed.

**PASS — review-page resources.** Moodboard, comparison and selector images loaded. 42 observed requests stayed on the lab origin; zero external requests and zero Runtime exceptions in this focused resource check. CSP sets `connect-src 'none'`; lab source imports no production code. Evidence: [lab-resource-check.json](lab-resource-check.json).

**PASS — exact screenshot sizes.** Nine primary images verified with PIL: three 1440×900 dashboards, three 1024×768 POS views, three 390×844 recorder views. Native screenshot scaling was detected during review and corrected using explicit browser capture dimensions. Both old baselines have exact-size matched primary captures too. See [screenshot-dimensions.json](screenshot-dimensions.json). Screenshots are actual browser rendering, not AI mockups.

**PASS — syntax.** `node --check design-lab/lab.js` and `node --check design-lab/serve.mjs` exit 0. The static lab needs no build or package installation.

## Production build check

**PASS — existing Antigravity frontend.** Ran from its actual frontend directory:

```text
node node_modules/vite/bin/vite.js build --outDir E:/Capstone/toko-rina-ui-redesign-v2/design-lab/.runtime/antigravity-build
```

Vite 5.4.21, 101 modules, completed in 2.81 seconds. index.html 5.49kB; CSS 94.99kB; JS 1,136.31kB (gzip 255.41kB). Existing >500kB chunk warning remains. The external outDir warning confirms it did not empty another directory; no --emptyOutDir was used. Output is isolated under V2's ignored runtime folder. This verifies the preserved prior UI builds, not a production integration of the new concepts.

## Existing DOM-contract check

**PASS — 0 baseline regressions in the preserved Antigravity tree.** `node scripts/dom-contract-check.mjs --verify` exit 0. All nine checks passed: static IDs, dynamic IDs, resolved static getElementById references, query selectors, window globals, static/dynamic inline handlers and static/dynamic data attributes. Current static IDs: 767 (three additions); globals: 470; static/dynamic inline handlers: 246/85. The check explicitly states live E2E is still required. It was not run against the isolated prototypes, which intentionally do not impersonate the production DOM contract.

## Repository and AE protection check

**PASS.** Compared the two pre-existing checkouts against fingerprints recorded before work. Main checkout: 264 tracked/untracked nonignored files checked; UI checkout: 287 checked. No file changed, no file disappeared, and their HEADs, complete Git status output, refs and AE stash hash remain unchanged. The V2 branch had already been added when fingerprints were taken; subsequent refs remain identical. Evidence: [protected-checkouts-before.json](protected-checkouts-before.json), [protected-checkouts-after.json](protected-checkouts-after.json).

New work is confined to design-lab/ and docs/ui-redesign-v2/. A separate ignored synthetic database and Vite/build caches were created only in the new V2 checkout. Existing source, databases and AE work in the two earlier checkouts were not edited. No commit, push, merge, deploy, stash application, reset or clean was performed.

## Comparison limitations

Both existing frontends ran against a new synthetic V2 database on port 5099. Their test-only Vite harness pairs the comparison origins before boot and logs native alerts to avoid a browser dialog deadlock. Thus screenshots faithfully compare the existing rendered UI, while native-dialog interactions and true disconnected-device behavior are not certified. Original production services were not modified. Five synthetic sale notes share the same total as prototypes; old catalogues filter the same eight material fixtures. Four original synthetic seed items remain in the test database and can affect old stock-alert counts. Old phone draft captures are empty; the proposed initial draft is prefilled for review.

The comparison servers are stopped after capture; the static lab remains available for user review. No full feature-parity claim is made.
