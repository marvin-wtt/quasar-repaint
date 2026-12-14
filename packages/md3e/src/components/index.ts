import type { App, Component, Plugin } from 'vue'
import { MBtn } from './Md3eBtn.js'
import { MBtnGroup } from './Md3eBtnGroup.js'
import { MFab } from './Md3eFab.js'
import { MFabAction } from './Md3eFabAction.js'
import { MSlider } from './Md3eSlider.js'
import { MToolbar } from './Md3eToolbar.js'

export { Md3eBtn, MBtn } from './Md3eBtn.js'
export { Md3eBtnGroup, MBtnGroup } from './Md3eBtnGroup.js'
export { Md3eFab, MFab } from './Md3eFab.js'
export { Md3eFabAction, MFabAction } from './Md3eFabAction.js'
export { Md3eSlider, MSlider } from './Md3eSlider.js'
export { Md3eToolbar, MToolbar } from './Md3eToolbar.js'

/** Components registered by {@link Md3eComponents}, keyed by their global name. */
export const md3eComponents = {
  MBtn,
  MBtnGroup,
  MFab,
  MFabAction,
  MSlider,
  MToolbar,
} as const satisfies Record<string, Component>

export type Md3eComponentName = keyof typeof md3eComponents

export interface Md3eComponentsOptions {
  /** Register only these components. Default: all of them. */
  components?: readonly Md3eComponentName[]
}

/**
 * Registers the MD3E wrappers globally as `MBtn`, `MBtnGroup`, `MFab`, `MFabAction`,
 * `MSlider` and `MToolbar` (use them as `<m-btn>` etc.).
 *
 * @example
 * app.use(Md3eComponents)
 * app.use(Md3eComponents, { components: ['MBtn', 'MToolbar'] })
 */
export const Md3eComponents: Plugin<[Md3eComponentsOptions?]> = {
  install (app: App, options: Md3eComponentsOptions = {}) {
    const names = options.components ?? (Object.keys(md3eComponents) as Md3eComponentName[])
    for (const name of names) {
      const component = md3eComponents[name]
      if (!component) throw new Error(`[quasar-repaint-md3e] Unknown component: ${ String(name) }`)
      app.component(name, component)
    }
  },
}
