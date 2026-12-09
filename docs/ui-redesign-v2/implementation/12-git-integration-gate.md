# Git integration gate — 9 December 2026

User authorized commit, push, PR and merge only after required checks pass. **Merge to main is stopped: confirmed security and data-integrity gates fail.** A feature-branch commit and draft PR are appropriate review artifacts; they do not certify production readiness. No deployment or protected-branch bypass is authorized.

## Repository verification

The requested `bssd874/Capstone-Project-ASAH-Toko-Rina` resolves through the connected GitHub API to canonical repository `Andikaputh/asah-a26-cs212-toko-rina-2`, stable repository ID `1455417815`. Querying both names returned the same ID/clone URL, matching the existing origin. Origin was not repointed. Connector reports push permission, not administrative permission.

Worktree remains `E:\Capstone\toko-rina-ui-redesign-v2`, branch `feat/ui-reference-driven-redesign`. Fetch succeeded using approved network execution. Fetched origin/main is `60c2a0d92082d0547caf94e105a19da282563861`; before the redesign commit, HEAD and origin/main had 0/0 committed divergence. Therefore no newer FS/AE main commits need conflict resolution at this gate.

Original checkout is on main at the same HEAD and contains pre-existing untracked documentation/images. It must not be updated, cleaned or overwritten. All three worktrees and AE stash `d088d6ea209d82926f31e21090ffacc05626936a` remain required. Remote-tracking refs may change through the expressly authorized fetch; that does not authorize changing contributor source or local main.

## Publication safety

All dirty/staged/untracked paths were inventoried locally and candidate text scanned for provider keys, private keys, credential-bearing URLs and credential assignments. The two reported credential-like literals are deliberate noncredential test sentinels in `user-presentation.test.mjs`; no provider/private key was found. Existing factory login defaults in unchanged authentication semantics originate in the frozen source; this UI integration does not introduce a private store credential. It does not certify the old authentication implementation as secure.

Exclude local environments, dependencies, databases, raw table snapshots, archives, caches, status/log files, the Antigravity contributor patch, other-checkout inventories and unreviewed historical screenshots. Two queue snapshots contain contact fields and stay local/ignored. Only seven visually inspected user-workspace captures using known disposable seed accounts are selected. No real store database or actual customer dataset is intended for publication. The historical baseline harness remains local because it includes synthetic authentication instrumentation. Original research artifacts are preserved locally; some historical image links in the review pack intentionally refer to unpublished evidence.

Runtime, original inventory and immutable baseline are not regenerated or force-added. Publication safety results are recorded in a compact summary; the detailed path/hash inventory remains ignored. Review all staged files before committing; screenshots and pattern scanning alone are not a functional parity certificate.

## Current validation

- Frontend build PASS, 125 modules; existing >500kB bundle warning.
- Original DOM checker PASS all nine categories, zero missing baseline contracts.
- Pinned freeze contract PASS: 650 controls, 459 full handlers, 378 relationship references inventoried, original business-service hashes unchanged.
- 17 routing/cache/user-projection/controller-adapter tests PASS. Controller user-write cases use mocks.
- New critical gate uses actual backend repository code and SQLite `:memory:` only: base-unit CASH, BCA, QRIS and TEMPO stock/ledger cases PASS; tempo receivable PASS.
- **Alternate-UOM FAIL:** 145 base units, 1 DUS with conversion 20; expected 125, actual 144. Test exits nonzero. No store DB or existing preview transaction is mutated.
- HTML, CSV quoting/BOM and legacy Excel serialization PASS using an in-memory file sink. Actual format remains `.xls` HTML, not XLSX. Real download/PDF/thermal paths are not certified by these tests.
- Fresh GET-only anonymous checks on named disposable backend return 200 for items (including buy price), users, settings and stock-opname history. **Server authorization P0 remains.**
- Synthetic source probe still shows PIN/Admin-secret bodies can reach backend log details. **Credential logging P0 remains.** No actual credential mutation was performed.
- Historical real-browser sale, print callback `finalMetode` failure, report navigation and queue evidence remain in 04/07/09/11; they are not relabelled fresh passes. Full sync, PDF/thermal, actual XLSX, physical devices and business-flow permutations remain incomplete.

Fresh critical test: `node scripts/integration-regression.mjs`; [results](evidence/integration/critical-regression.json). Source is explicit about repository-level/in-memory scope; no mocked UI endpoint or false business-flow success is used.

## Main decision and review handoff

Do not merge this branch to main, enable auto-merge, force push, bypass approvals or change backend business rules under Git integration. FS must resolve authenticated access/confidential responses, credential log redaction, converted-unit stock persistence and receipt callback scope. Re-run blocked regression cases and repository CI/approvals afterwards.

Feature branch publication, draft PR URL, final commit hash and final remote verification are reported in the chat because hashes/URLs are only known after this document's commit. The commit message requested by the user is `feat(ui): implement Concept A structural UI/UX redesign with feature preservation`; the title expresses the redesign's preservation objective, while these failed gates explicitly prevent a claim of full verified parity.

For a teammate reviewing the feature branch after publication:

```powershell
git fetch origin
git switch --track origin/feat/ui-reference-driven-redesign
# If the local branch already exists, switch to it and inspect its status first.
```

There is no updated redesign main to retrieve while the merge gate fails. After a future approved merge, teammates with a clean local main can run `git switch main` then `git pull --ff-only origin main`. Do not discard local changes to run those commands.
