// Quasar's JS wrapper has no standalone declaration outside a prepared CLI app.
// It returns the supplied callback unchanged.
declare module 'quasar/wrappers' {
  import type { App } from 'vue'
  export function boot<T extends (params: { app: App }) => void>(callback: T): T
}
