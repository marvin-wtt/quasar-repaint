// Opt-in global component typings for Md3eComponents / the components boot file.
// Enable with tsconfig "types": ["@inscriva/quasar-repaint-md3e/components/global"].
// The import/export keep this file a module, so the block below augments 'vue'
// instead of replacing it.
import type { MBtn, MBtnGroup, MFab, MFabAction, MSlider, MToolbar } from './index.js'

declare module 'vue' {
  interface GlobalComponents {
    MBtn: typeof MBtn
    MBtnGroup: typeof MBtnGroup
    MFab: typeof MFab
    MFabAction: typeof MFabAction
    MSlider: typeof MSlider
    MToolbar: typeof MToolbar
  }
}

export {}
