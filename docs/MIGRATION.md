# Migration from Anoyomoose's packages

Inscriva has only been inspected read-only. This document does not authorize or claim an application migration. First validate these library tarballs, then obtain explicit owner approval for a separate consumer change.

Replace the dependencies with `@inscriva/q2-fresh-paint-core` and `@inscriva/q2-fresh-paint-md3e`. Local candidate tarballs can be used before an approved npm release. Update root, boot, palette and component imports from `@anoyomoose/` to `@inscriva/`; update Sass imports to `/theme/...` (the legacy `/dist/theme/...` asset paths are also exported).

```ts
import { freshPaint } from '@inscriva/q2-fresh-paint-core';
import { md3eTheme } from '@inscriva/q2-fresh-paint-md3e';

// In the existing Quasar configuration:
// boot: ['~@inscriva/q2-fresh-paint-md3e/boot', ...existingBootFiles]
// vitePlugins: [...existingPlugins, freshPaint({ themes: [md3eTheme(existingOptions)] })]
```

Preserve the consumer's seed colors, semantic seed overrides, scheme, contrast, runtime palette use and `src/theme/md3e` overrides. Use explicit `appDir` if Vite's root is the workspace rather than the application. Keep `src/css/quasar.variables.scss` present, with no brand hard assignments, so Quasar compiles source Sass and theme/runtime palette mappings remain effective. Keep any deliberate application overrides and review their precedence.

Update the application's lockfile and confirm that the new MD3E resolves its intended new core peer, without pulling the original core through another dependency. Run its dev and production builds, type/unit/browser checks, and affected dialog/menu/notification/picker states. Pay attention to custom option slots/colors and inherited dark mode. The fork intentionally pairs the selected foreground correctly for both normal and vibrant menus.

Only after that succeeds, remove the two corresponding Fresh Paint `patch-package` files. Keep unrelated patches and keep `patch-package` itself if other dependencies still need it. Commit the dependency/import/patch removal as a separate consumer change so the previous locked packages and patches remain a rollback path.

The initial library matrix uses the inspected Inscriva versions: Quasar 2.35.3, app-vite 3.10.4, Vite 8.3.8, Vue 3.5.45 and Sass/Sass Embedded 1.108.2 on Node 24.18.0. This is not a claim that the actual Inscriva application has passed against the fork, nor that all Quasar/Vite versions in upstream's former peer ranges are supported.
