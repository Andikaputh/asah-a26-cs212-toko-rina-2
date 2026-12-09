# Concept A design tokens

Source of truth: `design-lab/lab.css`, Concept A screenshots and actual prototype implementation. Only approved SVG geometry was reused from the lab; its fixtures, simulated scenarios and application state were not imported into production.

| Source token | Exact value | Production token |
|---|---|---|
| accent | `#285CAA` | `--tr-primary` |
| accent-hover | `#214C8D` | `--tr-primary-hover` |
| ink | `#253242` | `--tr-text` |
| muted | `#657080` | `--tr-text-muted` |
| line | `#DFE3E8` | `--tr-border` |
| soft | `#EDF2F9` | `--tr-accent` |
| paper | `#FFFFFF` | `--tr-surface` |
| background | `#F5F6F8` | `--tr-bg` |
| radius | `8px` | component/card radius |
| success badge foreground/background | `#34704B` / `#EDF5EE` | success semantic text/background |
| warning foreground/background | `#855715` / `#FFF3DC` | warning semantic text/background |
| destructive button | `#AD3429` | danger solid |

Typography uses Inter, Segoe UI and system fallbacks without adding a remote-font dependency. Source body is 14px, section heading 16px, headline 28px, with tabular numbers. Production has additional compact monetary labels and input sizes for complete operational forms. Main sidebar is 218px; the tablet icon rail is 68px; primary header is 64px. Spacing follows 4/8/12/16/24px. Small input radii are 6px; primary panels are 8px. These are explicit component adaptations, not screenshot-estimated source colors.

Existing dark mode is preserved as a graphite/blue extension because the approved prototype specifies light mode. Dark surfaces, hover, border and supplementary semantic colors are production extensions; they are not falsely described as exact prototype tokens. Focus uses a visible blue outline, with a lighter blue in dark mode. Disabled, warning and error states retain textual feedback and do not rely on color alone.

The shared style bridge reaches legacy-rendered forms, tables, comboboxes, dialogs and dynamically inserted rows. New cashier components consume the same semantic variables. Brand blue is separate from success green. Native browser alerts remain a known baseline exception to the visual system until their controller flow receives FS review.
