# User management and permissions: final polish

9 December 2026. Implemented in isolated `feat/ui-reference-driven-redesign` at freeze HEAD `60c2a0d`. **Restricted visual review with disposable data; not release/unrestricted-test clearance.** Existing backend authorization blocker in 09 remains, and a synthetic source probe confirms credential-body logging risk described below.

## Actual changes

- One page header: Pengguna & izin, description, primary **Tambah pengguna**, contextual **Keamanan Admin**. Duplicate card heading removed from presentation. The creation controller supports Kasir and Pencatat, so the broader label is accurate.
- Compact identity cell combines name, username, account code and existing phone information. Original nine-cell structure remains for compatibility; redundant number/code/PIN columns are visually omitted, with account code retained in identity. Role, discount limit, void permission, actual account status and every existing action remain.
- Row height measured about 126px for staff before → 70px after; all three rows consistent. One overflow trigger replaces stacked actions. The menu reuses the original action buttons, includes meaningful SVGs/destructive styling, Arrow Up/Down/Home/End, Escape focus restoration, Tab exit and outside dismissal. It is portalled outside scrollable tables to avoid clipping.
- Inspected the actual former shield/key action: `alertResetPinKasir` only displayed a message claiming a default reset; it never called an endpoint or updated state. It now reads **Informasi reset PIN** and reports that limitation without displaying a PIN. No fake reset success is claimed. The actual separate `resetPinUserAction` remains callable through a masked presentation adapter; no new reset action is granted to table rows.
- Administrator row retains only its original protected-account information action. No delete, user-edit or reset grant added. Admin credential management stays separate and still invokes the original verification/controller.
- Dedicated masked forms replace native create/edit/security questions. Existing PINs are never prefilled. Blank edit PIN means retain the controller-owned current value; discount semantics and original APIs/storage remain. The existing editor only updates PIN/discount; this change does not invent name/role/status editing that the controller lacks. Role assignment remains in creation and existing pending approval.
- Exposed the existing Persetujuan workspace as an explicit tab, preserving original approval/rejection/role controls and handlers. There were no pending fixtures during the browser check.
- All **62 permission checkboxes in seven groups** retained. Two columns on desktop, one on tablet/mobile. Fixed a legacy `span 3` on the final group that created implicit columns even after a two-column rule. Original role values, disabled special grants and Admin protection preserved; no permission values saved/changed in this pass.
- Shared action-cell presentation keeps original DOM/handlers and aligns existing buttons horizontally. Checked units, warehouses, contacts, sales history, purchase history and opname history. No business service/backend/API/schema/auth storage changed.

## Credential projection and review surface

The original user renderer interpolates a PIN into both a display cell and `editUserModal(...)` inline arguments. Previous masking only removed the cell text after rendering. The new **pre-insertion projection** is installed on the specific `#table-user-tbody.innerHTML` boundary before `initLegacyLogic()` runs. It ignores incoming legacy markup and produces escaped rows from public display fields, without reading PIN/password fields. Existing source/controller functions remain byte-identical. Static Admin sample PIN text was also removed from the original template.

This is deliberately stronger than CSS masking or an after-insertion observer. A DOM scan of the workspace/editor returned false for credential strings in markup, credential arguments in edit handlers, and prefilled password inputs. Tests use throwing credential getters to verify the public row projection does not read those fields. It is **not** a claim that legacy in-memory/localStorage credentials or backend responses are safe.

The prompt adapter supplies already-reviewed form values to the original controller's known questions and restores native prompt afterwards, including failures. Admin verification can await the original API before asking its subsequent questions. FS must review this presentation adapter, the instance-specific render boundary, and the semantic correction of the nonfunctional information-only reset action. Source baseline/handlers were not regenerated to hide these runtime adaptations.

## Observed checks

| Check | Actual result |
|---|---|
| Build | PASS, 125 modules; existing large bundle warning remains |
| Original DOM checker | PASS 9 categories, zero missing baseline contracts |
| Extended local and pinned freeze | PASS 650 controls, 459 complete handler expressions, 378 relationship references inventoried; original business-service hashes unchanged |
| Automated tests | **17 pass**: 9 routing/cache and 8 user projection/controller/adapter tests. Original create supports both roles/register→activate; edit preserves PIN and discount orchestration; delete protects Admin. Controllers run against mocked services, not a real account write |
| Search | Name query Budi and code PENCATAT-03 each give 1/3; absent keyword gives 0/3; clearing restores list |
| Menu/keyboard | Three staff actions; only protected-info action for Admin. ArrowDown moves to reset information; Escape closes and restores trigger focus; Enter opens edit |
| Editor/security | Old PIN inputs empty, type=password, no value attribute. Creation supports kasir/pencatat, required PIN prevents empty submission; cancellation preserves 3 seed accounts. Admin security fields empty/masked |
| Dialog geometry/focus | 560px at desktop/tablet, 360px at 390px viewport; height within viewport. Focus wraps to close button and Escape restores Tambah pengguna |
| Delete | Original native confirmation opened for disposable seed recorder; explicitly cancelled; 3 accounts remain. Real permanent deletion was not executed |
| Permission roles | Kasir 14 checked/2 disabled; Sales 3 checked/2 disabled; Admin 62 checked/62 disabled. No checkbox values or saved permission grants changed |
| Responsive | Users/matrix at 1440×900, 1920×1080, 1024×768, 390×844; no horizontal page overflow. Tables scroll within their container. Browser emulation only |
| Shared tables | 4 unit rows with 3 actions each, 4 warehouse rows with 2, 3 customer and 2 supplier rows with 1, 9 sales-history rows with 2: visible action buttons aligned. Empty purchase/opname history establishes no populated-row/action parity |

Evidence: [forms/security](evidence/user-polish/forms-and-security.json), [actions/matrix](evidence/user-polish/actions-and-matrix.json), [search/approval](evidence/user-polish/search-and-approval.json), [DOM scan](evidence/user-polish/credential-dom-scan.json), [responsive geometry](evidence/user-polish/responsive-geometry.json), [final matrix columns](evidence/user-polish/permission-grid-final.json), [final modal](evidence/user-polish/modal-geometry-final.json), [shared table sweep](evidence/user-polish/shared-table-sweep.json).

Some initial browser captures reflected the preceding paint/frame and were not used as final evidence. The verified before image is `users-before.jpg`; final table/matrix/form images were recaptured and visually inspected after the current state painted. Earlier geometry JSON showing implicit three-column layout or an undersized new modal is intermediate evidence, superseded by the final grid/modal files above.

## Before and after

![Before: stacked account actions](evidence/user-polish/users-before.jpg)

![After: compact user workspace](evidence/user-polish/users-final-1440.jpg)

More final captures: [action menu](evidence/user-polish/user-action-menu-final.jpg), [permissions desktop](evidence/user-polish/permissions-final-1440.jpg), [permissions tablet](evidence/user-polish/permissions-final-1024.jpg), [permissions phone](evidence/user-polish/permissions-final-390.jpg), [create desktop](evidence/user-polish/create-form-final-1440.jpg), [create phone](evidence/user-polish/create-form-final-390.jpg). Final user captures at the other viewport sizes retain the same compact row geometry; the latest header icon change is shown in the 1440 capture.

## Confirmed remaining security/functional blockers

The unchanged backend activity logger falls back to `JSON.stringify(body)` for user PIN updates and Admin verification/security requests (`fullstack/backend/middleware/activityLogger.js:329`). **A source-level VM probe with synthetic canaries** confirms sensitive fields can reach log details for `/api/users/:id/pin`, `/api/settings/verify-admin`, `/api/settings/admin-security`. Register has a dedicated noncredential log path. [Boolean-only probe evidence](evidence/user-polish/logging-source-audit.json); `scripts/audit-review-log-redaction.mjs` reproduces it without network calls or actual credentials.

**FS backend/security owner:** redact credentials before every log sink and add request/response log tests, alongside the existing authenticated server identity/permission enforcement and storage review from 09. No actual credential-changing operation was exercised through that unsafe backend logger. UI projection/masked inputs cannot fix server logging or storage. No backend or authentication/storage refactor was performed under this polish pass.

End-to-end account creation, PIN/password changes, successful permanent deletion, populated approval accept/reject, persistence of discount limits after backend resynchronization, permission-save persistence, physical keyboard/device and the complete auth matrix remain **unverified**, not passed. New credential entry requires the user to complete that browser step; destructive account deletion was limited to confirmation/cancel. Mocked controller tests cover orchestration only. Previous print/UOM/sync/export/backend defects remain open. No claim of complete application parity or merge readiness.

## Changed files and review

Production additions: `src/ui/userPresentation.js`, `userWorkspace.js`, `tableActions.js`, `src/styles/user-workspace.css`. Integration changes: `src/app.js`, `src/ui/conceptA.js`, `dialogs.js`, `src/components/ui/icons.js`; one display-only literal in `src/views/tabs/PengaturanTab.js`. QA: `scripts/user-presentation.test.mjs`, `audit-review-log-redaction.mjs`; documentation/evidence in this directory. The original backend and all frontend business services remain unchanged.

Git: same isolated branch/freeze HEAD, seven tracked production files now modified across the full redesign; new source/scripts/docs remain untracked. No staged files, commit, push, merge or deployment. Main checkout/Antigravity/AE stash protection is recorded in this evidence folder. Review the full new source; `git diff --stat` omits untracked implementation.

Checks from `fullstack/frontend`:

```powershell
npm run build
node scripts/dom-contract-check.mjs --verify
python scripts/capture-ui-contracts.py --verify
python scripts/capture-ui-contracts.py --verify-freeze
node --test scripts/route-policy.test.mjs scripts/user-presentation.test.mjs
node scripts/audit-review-log-redaction.mjs
```

Existing manual Git review commands in 09 include the new directories and PengaturanTab via the frontend source staging scope **except** the explicitly listed template files: add `fullstack/frontend/src/views/tabs/PengaturanTab.js` when staging this follow-up. Suggested full-branch commit remains `feat(ui): implement Concept A workspaces and correct review blockers`. No publication is automatic; draft PR remains restricted review.

Preview [production UI](http://127.0.0.1:5173/). If stopped, run `node scripts/review-server.mjs` from `fullstack/frontend`; it uses the existing ignored disposable database/backend on loopback 5199. Do not substitute a store database.
