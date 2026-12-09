# Approved Concept A implementation

Approval: user instruction of 9 December 2026, Asia/Jakarta. **Concept A — Modern SaaS Commerce / Option 01 is approved for all roles and modules.** The earlier A/B/C recommendation is superseded. The historical research pack and competing prototypes remain preserved as review history, not implementation guidance.

Worktree: E:/Capstone/toko-rina-ui-redesign-v2, branch feat/ui-reference-driven-redesign, starting HEAD 60c2a0d. Production source was unchanged at this turn's start. Prior untracked design-lab/ and docs/ui-redesign-v2/ are preserved. No reset, clean, stash application, commits, pushes or deployment is authorized/performed.

The actual Concept A source supplies primary #285CAA, hover #214C8D, ink #253242, muted #657080, line #DFE3E8, soft #EDF2F9, white #FFFFFF, background #F5F6F8 and 8px component radius. Admin uses persistent module navigation; cashier uses a compact catalogue list plus transaction pane; recorder uses catalogue list/draft navigation and a persistent primary action. Existing production capabilities absent from the prototype must still be available.

Before markup changes, inventory captured 650 static controls, 459 full event expressions (406 distinct location/event rows), 378 relationship/mutation/listener references and all 36 report identifiers. Existing freeze DOM checker passed. Extended immutable export: evidence/freeze-extended-contracts.json. That export augments, never replaces, the original freeze baseline copied byte-for-byte from the prior audit.

Frozen areas: backend sources, all legacy services/calculations, authentication/permission controllers, database contracts, offline and socket logic, AI work and dependencies. A presentation adapter may read existing state, decorate DOM, and invoke the same public UI handlers, but cannot independently authorize transactions, substitute business calculations or fabricate data. Controller defects requiring FS review are tracked separately.

AI UI preparation is limited to reusable draft/review-region styling and a documented extension contract. No candidate AI feature is assumed approved, no dummy predictions or enabled AI controls are created, and no customer/transaction data is transmitted to a provider. Team-trained main AI and optional supporting APIs remain an architectural boundary.

Testing uses a new disposable copy of the backend under implementation/.runtime/backend on port 5199. The production frontend is served by Vite on recognized port 5173, with /api proxying exclusively to that disposable backend. No original database or previous test database is reused. The review-only server is never imported in production.
