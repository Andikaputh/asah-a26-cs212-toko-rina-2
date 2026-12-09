# Sidebar blocked at eight workspaces — corrected

9 December 2026. The user screenshot shows `Ruang kerja (8)` and the capacity notice. This exposed a presentation regression introduced by the previous correction: normal primary/submenu navigation was blocked whenever its destination was not already among eight open tabs. The previous seven-module sweep did not exercise this combination of existing forms plus a new destination.

Normal navigation now continues beyond eight destinations without closing or replacing an existing draft. At the native MDI threshold, the presentation adapter registers the authorized destination itself, bypassing only the legacy private creation function that automatically evicts a tab. Existing selection, closing, role guards and draft snapshot/restoration remain. The explicit extra-copy action retains its existing capacity restriction and now explains that normal navigation remains available. Successful navigation clears the obsolete capacity notice.

Session restoration no longer truncates the authorized saved tab list to eight. Account isolation, identifier validation, canonical labels, markup sanitization and permission filtering remain.

Changed: `src/ui/roleNavigation.js`, `src/ui/workspaceCache.js`, `scripts/route-policy.test.mjs`. No business-service/backend/baseline changes or commits.

Browser QA on disposable data:

- Normal navigation opened Reports as workspace 9, then Settings Backup as workspace 10; every previous tab ID remained present.
- All seven primary sidebar destinations worked at ten workspaces, with matching active module, no capacity notice or duplicate prompt.
- Reload and reauthentication restored all ten tabs.
- Cashier draft: quantity 2 × 78,000 = 156,000 preserved before/after reload.
- Purchase draft: quantity 3 × 52,000 = 156,000 preserved before/after reload.
- Drafts were not submitted; no test transaction or purchase was saved.

Automated test now exercises 33 authorized restored destinations with a later cashier draft; all 9 tests pass. Production build and original/local/pinned-freeze DOM contracts pass. Existing large-chunk warning remains. Other P0/backend and release limitations in 09 remain unchanged.

Evidence: [browser results](evidence/review-blockers/sidebar-cap-fix.json), [screenshot](evidence/review-blockers/sidebar-ten-workspaces.jpg).
