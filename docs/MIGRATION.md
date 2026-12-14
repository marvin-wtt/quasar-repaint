# Migrating from Anoyomoose's Fresh Paint packages

Install matching Quasar Repaint core and MD3E versions together. If a registry release is unavailable, use both locally verified tarballs as described in the [installation guide](../README.md#installation-and-setup).

| Original import prefix | Quasar Repaint prefix |
| --- | --- |
| `@anoyomoose/q2-fresh-paint-core` | `@inscriva/quasar-repaint-core` |
| `@anoyomoose/q2-fresh-paint-md3e` | `@inscriva/quasar-repaint-md3e` |

Update root imports, the Quasar boot entry, `/palette`, and `/components/Md3e…` imports. Use `/theme/…` for Sass assets; legacy `/dist/theme/…` paths remain exported. Wrapper names and aliases remain available. See the [complete configuration](../README.md#installation-and-setup).

Preserve your seed colors, scheme, contrast, semantic seed overrides, runtime palette use, and `src/theme/md3e/` files. Set `appDir` explicitly if Vite starts at a workspace root rather than the application. Keep `src/css/quasar.variables.scss` present so Quasar compiles Sass. Hardcoded brand color assignments override runtime palette mappings; move palette customizations to the [theme override files](../packages/md3e/docs/colors.md#user-overrides).

Review headers and footers using `bg-primary text-white`: the theme defaults to `surface-container` with `on-surface` foreground. Docked and floating toolbars have different button conventions; see the [toolbar guide](../packages/md3e/docs/Md3eToolbar.md). Existing local overrides can replace entire theme stylesheets, so compare them with updated package styles.

Update your lockfile and check that MD3E resolves the new core peer rather than the original core. Run development/production builds, typechecks, and application tests, including light/dark states, menus, dialogs, notifications, and picker popups. Quasar Repaint includes fixes for these states; custom colors and slots still need application-level verification. The [tested compatibility matrix](../README.md#compatibility) is narrower than all possible Quasar 2 configurations.

If you use `patch-package`, compare each Fresh Paint patch with the maintained source and your tests before removing it. Keep unrelated patches and retain the patch tool if other dependencies need it. Commit dependency, import, and patch removal changes together so the previous lockfile remains a rollback path.
