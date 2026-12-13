import { existsSync, mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs'
import { resolve, dirname, basename, parse } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
// Use inline types to avoid version mismatches when the consumer has a
// different vite version than what we built against.
interface VitePlugin {
  name: string
  enforce?: 'pre' | 'post'
  config?: () => any
  configResolved?: (config: any) => void
  transform?: (code: string, id: string) => { code: string; map: null } | null
  buildEnd?: () => void
}

import { resolveStyleFile } from './utils.js'

export interface ThemeDescriptor {
  /** Unique name — used for generated vars filename and user override dir resolution */
  name: string
  /** Absolute path to theme's SCSS directory (variables.scss, base.scss, components/) */
  dir: string
  /** Optional: returns Sass variable content, written to .quasar/theme.<name>.scss */
  generateVariables?: () => string
  /**
   * Regexes to strip from Quasar's Sass source before compilation.
   * Applied to the Quasar entry file (dist mode) and to individually
   * imported Quasar source files (source mode) via a Sass importer.
   * Use Sass/indented syntax — regexes run on raw Sass, not compiled CSS.
   * Line endings are normalized to \n before matching.
   */
  stripRules?: RegExp[]
}

export interface FreshPaintOptions {
  /** Ordered array of themes to apply */
  themes: ThemeDescriptor[]
  /** Base directory for user overrides. Default: 'src/theme' (relative to app root) */
  userThemeDir?: string
  /**
   * Explicit app root directory. By default the plugin walks up from Vite's
   * `config.root` to the nearest directory containing a package.json, so that
   * monorepo / workspace setups (where `config.root` may point at a nested
   * source dir) resolve to the actual app package. A workspace root cannot
   * discover a child application by walking upwards; pin this option there.
   * Relative paths are resolved against Vite's `config.root`.
   */
  appDir?: string
}

// Regex to detect Quasar's prepended variables import (both .sass and .scss syntax)
const quasarVarsImportRe = /@import\s+((?:(?:'[^']*'|"[^"]*")\s*,\s*)*)(['"])([^'"\n]*quasar\/src\/css\/variables\.sass)\2[ \t]*;?[ \t]*(?:\r?\n)?/

function styleImport(file: string, indented: boolean): string {
  return `@import '${file.replace(/'/g, "\\'")}'${indented ? '' : ';'}`
}

function afterModuleDirectives(source: string): number {
  const last = [...source.matchAll(/^@(?:use|forward)\b[^\n]*(?:\n|$)/gm)].at(-1)
  return last ? last.index! + last[0].length : 0
}

/**
 * Normalize a filesystem path for use inside Sass `@import` statements and
 * Vite module ids. Windows paths use backslashes, which Sass treats as
 * escape characters inside quoted strings — imports like
 * `@import 'C:\app\.quasar\theme.foo.scss'` fail to resolve. Forward
 * slashes work on every platform (and match Vite's own id normalization).
 */
function toPosixPath(p: string): string {
  return p.replace(/\\/g, '/')
}

/**
 * Walk upwards from `startDir` to find the nearest directory containing a
 * package.json. This is the app's package root. In monorepos / npm
 * workspaces, Vite's `config.root` is not always the app package directory
 * (e.g. it may be a nested `src/` dir). This finds an ancestor manifest,
 * never a child workspace; use appDir when Vite starts at the workspace root.
 * Falls back to `startDir` if no package.json is found.
 */
function findPackageRoot(startDir: string): string {
  let dir = resolve(startDir)
  const { root: fsRoot } = parse(dir)

  while (true) {
    if (existsSync(resolve(dir, 'package.json'))) {
      return dir
    }
    if (dir === fsRoot) {
      return resolve(startDir)
    }
    dir = dirname(dir)
  }
}

/**
 * Apply strip rules to a string. Normalizes \r\n to \n first so that
 * Sass-syntax regexes work regardless of the file's line endings.
 * Returns the modified string, or the original if nothing matched.
 */
function applyStripRules(content: string, rules: RegExp[]): string {
  let result = content.replace(/\r\n/g, '\n')
  for (const rule of rules) {
    result = result.replace(rule, '')
  }
  return result
}

/**
 * Collect all component override files from a directory.
 * Returns a map of component name → file path.
 */
function collectComponentOverrides(dir: string): Map<string, string> {
  const overrides = new Map<string, string>()
  if (!existsSync(dir)) return overrides

  const files = readdirSync(dir)
    .filter(f => /\.(scss|sass)$/.test(f))
    .sort()

  for (const file of files) {
    const name = basename(file).replace(/\.(scss|sass)$/, '')
    overrides.set(name, resolve(dir, file))
  }
  return overrides
}

export function freshPaint(options: FreshPaintOptions): VitePlugin {
  let appDir: string
  let userThemeBaseDir: string
  let hasMatchedQuasarEntry = false

  // Collect strip rules from all themes
  const stripRules = options.themes.flatMap(t => t.stripRules ?? [])

  // Theme variable import paths (set in configResolved).
  // Stored as posix-style paths — safe to inject into Sass @import on all platforms.
  let themeImports: string[] = []

  // All component override files in order (appended to Quasar's main CSS entry)
  let allComponentOverrideFiles: string[] = []

  // Base theme files — array of paths, one per theme (appended to index.sass)
  let baseThemeFiles: string[] = []

  return {
    name: 'vite:fresh-paint',
    enforce: 'pre',

    config() {
      // Only register the Sass importer if there are strip rules to apply.
      // In source mode, Quasar's index.sass @imports individual files (like
      // core/dark.sass) which are resolved by the Sass compiler internally —
      // the transform hook never sees them. The importer intercepts these
      // imports and applies strip rules before Sass compiles them.
      //
      // We use `importer` (singular) to intercept file resolution before
      // Sass' built-in filesystem resolver. For URLs we can't handle (bare
      // module specifiers), we return null and Sass falls through to the
      // `importers` array where Vite's internal importer handles them.
      if (stripRules.length === 0) return

      const stripImporter = {
        canonicalize(url: string, context?: { containingUrl?: URL }) {
          // Already a file:// URL — only claim it if the file exists on disk
          if (url.startsWith('file://')) {
            try {
              const filePath = fileURLToPath(new URL(url))
              if (/\.(sass|scss)$/.test(filePath) && existsSync(filePath)) {
                return new URL(url)
              }
            } catch {}
            return null
          }

          // Resolve relative paths against the importing file's directory
          if ((url.startsWith('./') || url.startsWith('../')) && context?.containingUrl) {
            const baseDir = dirname(fileURLToPath(context.containingUrl))
            const resolved = resolve(baseDir, url)
            // Sass file resolution: try as-is, then with extensions
            for (const candidate of [resolved, resolved + '.sass', resolved + '.scss']) {
              if (existsSync(candidate)) return pathToFileURL(candidate)
            }
            // Try partial (_prefix)
            const partial = resolve(baseDir, dirname(url), '_' + basename(url))
            for (const candidate of [partial, partial + '.sass', partial + '.scss']) {
              if (existsSync(candidate)) return pathToFileURL(candidate)
            }
          }

          // Bare module specifiers — let Vite's importer handle
          return null
        },

        load(canonicalUrl: URL) {
          const filePath = fileURLToPath(canonicalUrl)
          const isSass = filePath.endsWith('.sass')
          const originalContent = readFileSync(filePath, 'utf-8')
          const strippedContent = applyStripRules(originalContent, stripRules)

          return {
            contents: strippedContent,
            syntax: isSass ? 'indented' as const : 'scss' as const,
            sourceMapUrl: canonicalUrl,
          }
        },
      }

      return {
        css: {
          preprocessorOptions: {
            sass: { importer: stripImporter },
            scss: { importer: stripImporter },
          },
        },
      }
    },

    configResolved(config: any) {
      // Resolve the app package root. `config.root` is NOT reliable in
      // monorepos / workspaces — it may be the repo root or a nested source
      // directory rather than the app package. Walk up to the nearest
      // package.json instead, unless the consumer pins it explicitly.
      appDir = options.appDir
        ? resolve(config.root, options.appDir)
        : findPackageRoot(config.root)
      userThemeBaseDir = resolve(appDir, options.userThemeDir ?? 'src/theme')

      // Ensure .quasar directory exists for generated files
      const quasarDir = resolve(appDir, '.quasar')
      if (!existsSync(quasarDir)) {
        mkdirSync(quasarDir, { recursive: true })
      }

      // Reset collections
      themeImports = []
      allComponentOverrideFiles = []
      baseThemeFiles = []
      hasMatchedQuasarEntry = false

      // Process each theme in order
      for (const theme of options.themes) {
        const userThemeDir = resolve(userThemeBaseDir, theme.name)
        const generatedVarsPath = resolve(appDir, `.quasar/theme.${theme.name}.scss`)

        // Job 3: Generate auto-generated variables file (if theme provides a generator)
        if (theme.generateVariables) {
          const generatedContent = theme.generateVariables()
          writeFileSync(generatedVarsPath, generatedContent)
        }

        // Build variable imports for this theme.
        // Three user override points surround the generated and package variables:
        //
        //   1. variables.pre.scss   — before generated vars (override generated tokens)
        //   2. (generated vars)     — tokens from generateVariables()
        //   3. variables.scss       — after generated, before package (reference generated tokens,
        //                             override package mappings with !default)
        //   4. (package vars)       — theme's own variable definitions
        //   5. variables.post.scss  — after everything (reference all tokens, hard assignments)

        // 1. User pre-variables (before generated — for overriding generated tokens)
        const userPreVarsFile = resolveStyleFile(userThemeDir, 'variables.pre')
        if (userPreVarsFile) {
          themeImports.push(toPosixPath(userPreVarsFile))
        }

        // 2. Auto-generated variables (if theme provides a generator)
        if (theme.generateVariables && existsSync(generatedVarsPath)) {
          themeImports.push(toPosixPath(generatedVarsPath))
        }

        // 3. User variables (can reference generated tokens, overrides package vars with !default)
        const userVarsFile = resolveStyleFile(userThemeDir, 'variables')
        if (userVarsFile) {
          themeImports.push(toPosixPath(userVarsFile))
        }

        // 4. Package theme variables
        const pkgVarsFile = resolveStyleFile(theme.dir, 'variables')
        if (pkgVarsFile) {
          themeImports.push(toPosixPath(pkgVarsFile))
        }

        // 5. User post-variables (can reference everything, use hard assignments to override)
        const userPostVarsFile = resolveStyleFile(userThemeDir, 'variables.post')
        if (userPostVarsFile) {
          themeImports.push(toPosixPath(userPostVarsFile))
        }

        // Collect component override files.
        // Per theme: user overrides replace package overrides (not both included).
        const pkgOverrides = collectComponentOverrides(resolve(theme.dir, 'components'))
        const userOverrides = collectComponentOverrides(resolve(userThemeDir, 'components'))

        const allComponentNames = new Set([...pkgOverrides.keys(), ...userOverrides.keys()])
        for (const name of allComponentNames) {
          const chosenPath = userOverrides.get(name) ?? pkgOverrides.get(name)
          if (chosenPath) {
            allComponentOverrideFiles.push(toPosixPath(chosenPath))
          }
        }

        // Resolve base theme file (CSS custom properties, global theme styles).
        // User override replaces package default within this theme.
        const baseFile = resolveStyleFile(userThemeDir, 'base')
          ?? resolveStyleFile(theme.dir, 'base')
        if (baseFile) {
          baseThemeFiles.push(toPosixPath(baseFile))
        }
      }
    },

    transform(code: string, id: string) {
      // Vite normalizes ids to forward slashes on Windows, but be defensive:
      // some plugins/frameworks pass raw absolute paths with backslashes,
      // which would break the path-based regex tests below.
      const cleanId = toPosixPath(id.split('?')[0])

      // Only process .sass and .scss files — including Vue <style lang="scss"> blocks
      // where the query string contains lang.scss or lang.sass
      const query = id.includes('?') ? id.split('?')[1] : ''
      const isSassFile = /\.(sass|scss)$/.test(cleanId)
      const isVueSassStyle = query.includes('lang.scss') || query.includes('lang.sass')
      if (!isSassFile && !isVueSassStyle) {
        return null
      }

      const isSass = cleanId.endsWith('.sass') || (isVueSassStyle && query.includes('lang.sass'))
      let result = code.replace(/\r\n/g, '\n')

      // Job 1: Inject theme variables before Quasar's defaults
      const quasarMatch = quasarVarsImportRe.exec(result)
      if (quasarMatch) {
        if (themeImports.length > 0) {
          const imports = themeImports
            .map(p => styleImport(p, isSass))
            .join('\n')
          // Quasar 2's current Vite plugin combines app variables and defaults
          // in one @import. Keep the app's imports first, including !default.
          const preceding = quasarMatch[1].replace(/,\s*$/, '').trim()
          const appImport = preceding ? `@import ${preceding}${isSass ? '' : ';'}\n` : ''
          const replacement = appImport + imports + '\n' + styleImport(quasarMatch[3], isSass) + '\n'
          result = result.slice(0, quasarMatch.index) + replacement + result.slice(quasarMatch.index + quasarMatch[0].length)
        }
      } else if (themeImports.length > 0 && !themeImports.includes(cleanId)) {
        // Quasar may omit its default import or replace it with a targeted
        // variable closure. Theme-specific variables must still be available.
        const insertAt = afterModuleDirectives(result)
        const imports = themeImports.map(p => styleImport(p, isSass)).join('\n')
        result = result.slice(0, insertAt) + (insertAt && !result.slice(0, insertAt).endsWith('\n') ? '\n' : '')
          + imports + '\n' + result.slice(insertAt)
      }

      // Inject theme files into Quasar's main CSS entry.
      // Component overrides are inserted BEFORE Quasar's core utilities
      // (animations, colors, size, flex, dark, etc.) so that utilities
      // beat our overrides by source order — no !important needed on
      // utility classes like .q-pa-*, .bg-primary, .text-white.
      // Base theme files are appended to the END so they have highest
      // source-order priority (CSS custom properties, brand fixes, etc.).
      //
      // Final order:
      //   1. Quasar components/directives/plugins
      //   2. Theme component overrides ← inserted before core
      //   3. Quasar core utilities (animations, colors, size, flex, dark)
      //   4. Theme base files ← appended to end
      //
      // This works identically for both source mode (src/css/index.sass)
      // and dist mode (dist/quasar.sass).
      const isQuasarEntry = /quasar\/(src\/css\/index|dist\/quasar)\.sass$/.test(cleanId)

      if (isQuasarEntry) {
        hasMatchedQuasarEntry = true
        // Apply strip rules to the entry file content. In dist mode this
        // is the monolithic quasar.sass that contains all rules inline.
        // In source mode, the entry only has @import statements so strip
        // rules won't match here — the Sass importer handles those files.
        if (stripRules.length > 0) {
          result = applyStripRules(result, stripRules)
        }

        // Insert component overrides BEFORE Quasar's core utilities.
        // Source mode: find @import './core/animations.sass'
        // Dist mode: find the "Animate.css additions" comment (first core file)
        if (allComponentOverrideFiles.length > 0) {
          const coreMarkerRe = /@import\s+['"]\.\/core\/animations\.sass['"]\s*\n|\/\*\n\s*\*\s*Animate\.css additions\n/
          const coreMatch = coreMarkerRe.exec(result)

          const overrideImports = allComponentOverrideFiles
            .map(f => '\n' + styleImport(f, isSass))
            .join('')

          if (coreMatch) {
            // Insert before the core marker
            const insertAt = coreMatch.index
            result = result.substring(0, insertAt) + overrideImports + '\n' + result.substring(insertAt)
          } else {
            console.warn('[fresh-paint] Quasar core utilities marker was not found; appended overrides may change utility precedence.')
            result += overrideImports
          }
        }

        // Append base theme files to the END (highest source-order priority)
        if (baseThemeFiles.length > 0) {
          const baseImports = baseThemeFiles
            .map(f => '\n' + styleImport(f, isSass))
            .join('')
          result += baseImports
        }
      }

      if (result !== code) {
        return { code: result, map: null }
      }

      return null
    },

    buildEnd() {
      if (!hasMatchedQuasarEntry && (allComponentOverrideFiles.length > 0 || baseThemeFiles.length > 0)) {
        console.warn(
          '[fresh-paint] Warning: Quasar\'s Sass entry was not processed. '
          + 'Import quasar/src/css/index.sass or quasar/dist/quasar.sass, keep an empty '
          + 'quasar.variables.scss so Quasar does not select precompiled CSS, and register '
          + 'freshPaint() after Quasar\'s Vite plugin.'
        )
      }
    },
  }
}
