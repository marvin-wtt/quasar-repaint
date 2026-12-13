// Quasar's JS wrapper has no standalone declaration outside a prepared CLI app.
// It returns the supplied callback unchanged; this boot file uses no app parameters.
declare module 'quasar/wrappers' {
  export function boot<T extends () => void>(callback: T): T
}
