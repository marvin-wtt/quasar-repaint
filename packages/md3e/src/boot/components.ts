// Opt-in boot file: registers all MD3E wrappers globally (<m-btn>, <m-toolbar>, ...).
// For typings, add '@inscriva/quasar-repaint-md3e/components/global' to tsconfig "types".

import { boot } from 'quasar/wrappers'
import { Md3eComponents } from '../components/index.js'

export default boot(({ app }) => {
  app.use(Md3eComponents)
})
