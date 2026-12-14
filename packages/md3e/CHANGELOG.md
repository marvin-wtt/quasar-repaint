# @inscriva/quasar-repaint-md3e

## 0.2.0

### Minor Changes

- ebf1321: Add opt-in global registration of the MD3E wrappers: the `Md3eComponents` Vue plugin (from `@inscriva/quasar-repaint-md3e/components`, optionally limited to a list of components), the `@inscriva/quasar-repaint-md3e/boot/components` Quasar boot file, and `GlobalComponents` typings via `@inscriva/quasar-repaint-md3e/components/global` in tsconfig `types`.

## 0.1.0

- Begin independent maintenance of Anoyomoose's MD3 Expressive theme, preserving its upstream history and attribution.
- Retain the merged 328px date-picker sizing fix; fix prompt label clipping, dark active side colors, scrollable menu item heights, selected-option contrast, picker popup framing and plain notification contrast.
- Preserve the vibrant-menu selected foreground when applying the menu fixes.
- Replace undeclared sibling dependencies with a pinned OkLAB release and a private, attributed Material 2026 source snapshot; preserve all 240 original palette cases in ESM and CJS.
- Bundle public palette declarations, type button models correctly, and expose boot, palette, six wrappers, theme assets and legacy Sass paths explicitly.
- Build and copy assets portably, retaining bundled third-party notices.
