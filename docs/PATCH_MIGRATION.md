# Patch reconciliation before implementation

## Implementation status, 2026-12-14

The historical reconciliation below is retained as audit evidence. All listed fixes are now present in maintained source:

| IDs | Implementation | Verification |
| --- | --- | --- |
| C1–C2 | Retained imported upstream traversal/appDir; corrected workspace discovery documentation | Root/nested/fallback and explicit appDir tests; isolated ESM/CJS declarations. |
| C3–C4 | Retained Windows normalization; source fix `7394f8e` adds quoted paths, modern comma/inline imports, optimized closures, module ordering and entry diagnostics | Core unit cases, both Sass implementations/source modes, real CLI and isolated Vite builds. |
| M1 | Retained imported 328px picker size | Sass compilation and browser layout/narrow/zoom scenarios. |
| M2 | Ported in `49acc6a` | Browser populated/focused prompt label stays in its form. Options separated by an hr retain Quasar's existing 16px padding. |
| M3 | Ported in `49acc6a` | Browser active item/router side inheritance and inactive muted side. |
| M4 | Ported in `49acc6a` | Browser two-line menu height, non-overlap and scrolling. |
| M5–M6 | Ported in `49acc6a`, using a private selected-foreground variable to preserve the vibrant variant | Browser normal/vibrant and QSelect contrast, side colors and keyboard selection. |
| M7 | Ported in `49acc6a` | Browser date/time/color popup framing and ordinary menu cases. |
| M8 | Ported in `49acc6a` | Browser light/dark plain/typed notification contrast and explicit color preservation. |

Commit `dd037a1` separately fixes the original button declaration's model type without adding runtime validation. All 240 palette cases pass built ESM/CJS; 36 browser scenarios pass Chromium/Firefox. See [validation](VALIDATION.md) for commands and limits. Source fixes remain separate from package branding/restructuring. No upstream PR has been submitted.

## Historical pre-implementation audit

Audit date: 2026-12-13. Sources: core `1e4c04f33411ef553de0e3de83da87ebec794865`; MD3E `b73d8c94ace9c9aa066a3295963b38e4927bb7ba`. See [provenance](UPSTREAM.md) for release commits, tarball checks and source comparisons.

Both complete patch files were read. Both apply cleanly to the exact original npm artifacts. No source fixes have been ported yet. Source presence and static cascade analysis do not establish rendered behavior; every regression below still needs execution against the rebuilt packages.

| ID | Current upstream status | Proposed action and required regression |
| --- | --- | --- |
| C1 | Present in `core/src/vite-plugin.ts`, merged PR #1 | Retain ancestor-manifest lookup. Test normal and nested roots, filesystem-root termination, and no-manifest fallback. |
| C2 | Present, including public `FreshPaintOptions.appDir` | Retain explicit relative/absolute app directory. Test generated-file and override locations. Correct documentation: ancestor traversal cannot find a child application from the workspace root. |
| C3 | Present for all import categories | Retain normalization. Test on real Windows and Linux, spaces and quoted paths, all variable layers, component replacement and base replacement. Normalization alone does not escape apostrophes in Sass strings. |
| C4 | Present before extension and Quasar-entry matching | Retain normalized module IDs. Test source/dist entry IDs, Vue Sass query IDs, both syntaxes, and ordinary JS exclusion. |
| M1 | Present in `md3e/src/theme/components/QDate.scss`, merged PR #1 | Retain `width` and `min-width: 328px`. Test controls, month grid, narrow screens, zoom, landscape and popup/dialog presentation. Fixed minimum width can overflow smaller available space. |
| M2 | Absent from `QDialog.scss` | Port form-section padding. Verify focused/populated prompt labels, options, long scrollable content, and dialog actions in both modes. |
| M3 | Absent from `QItem.scss` | Port active/dark specificity protection. Test side sections, route-active items, inactive items, avatar exclusions, and explicitly dark lists. |
| M4 | Absent from `QMenu.scss` | Port `flex-shrink: 0` for direct list children. Test constrained-height menus, two-line items, separators, virtualized QSelect lists and keyboard scrolling. |
| M5 | Absent from `QMenu.scss` | Preserve dark active-side contrast, but address variant inheritance together with M6. Its extra specificity otherwise beats the existing vibrant-menu side-color rule. |
| M6 | Absent from `QMenu.scss` | Preserve selected QSelect readability. Adapt the proposed foreground to the menu variant; the hardcoded important tertiary-container foreground also beats vibrant-menu selected text. Test explicit text/background utilities and custom option slots. |
| M7 | Absent from `QMenu.scss` | Port picker framing behavior. Test direct QDate/QTime/QColor children, ordinary and wrapped content, elevation, clipping and QPopupProxy dialog breakpoint. Existing theme code already uses `:has()` extensively. |
| M8 | Absent from `QNotify.scss`; proposed upstream in open PR #2 | Port plain-notification contrast behavior. Test light/dark, actions, typed notifications, custom classes and explicit colors. CSS cannot distinguish default white from explicitly requested white when the resulting classes are identical; document this policy. |

## Patch improvements requiring explicit behavior review

M5 and M6 expose a concrete interaction with an existing library variant. `.q-menu--vibrant` uses `--md3-tertiary` / `--md3-on-tertiary` for selected items. The supplied rules force `--md3-on-tertiary-container` in those states: M6 wins with `!important`, and M5 wins on specificity. A literal port would retain that defect.

Proposed implementation: define a private selected-foreground custom property on the menu, set it for normal and vibrant menus, and use it in the affected active-item and side-section rules. Keep the existing public classes and tokens. Add tests proving normal-menu patch behavior and vibrant-menu foreground/background pairing. Review nested menus and custom backgrounds before finalizing selectors.

M6's `[class*="text-"]` matches any substring, including classes such as `text-weight-bold` or application class names. M8's `[class*="bg-"]` also matches substrings, not class-token prefixes, and cannot see inline backgrounds. Initially preserve the patch's established cases, add negative cases, and document the intended precedence. Any selector narrowing or opt-out must be deliberate and verified; it is not an excuse to drop the contrast fixes.

The original M3/M5 selectors protect `.q-item--dark` states. Quasar and the theme also have `.q-list--dark` rules. Include a dark QList with and without explicit item darkness in regression coverage rather than assuming these selectors cover every layout.

## Validation boundaries

Completed: patch integrity; artifact digests; applicability to original artifacts; current-source reconciliation; static review of existing SCSS and relevant installed Quasar source; palette dependency source comparison; 240 published palette baseline cases.

Pending: source builds, declaration/ESM/CJS smoke tests, isolated tarball installation, real Vite hook integration, browser layout/contrast/focus tests, Linux CI, and Inscriva integration. No rendered fix or rebuilt package is marked passing here.
