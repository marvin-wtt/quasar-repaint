import { existsSync, mkdirSync, writeFileSync, readdirSync } from 'node:fs'
import { resolve, basename } from 'node:path'
// Use inline types to avoid version mismatches when the consumer has a
// different vite version than what we built against.
interface VitePlugin {
  name: string
  enforce?: 'pre' | 'post'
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
}

export interface FreshPaintOptions {
  /** Ordered array of themes to apply */
  themes: ThemeDescriptor[]
  /** Base directory for user overrides. Default: 'src/theme' (relative to app root) */
  userThemeDir?: string
}

// Regex to detect Quasar's prepended variables import (both .sass and .scss syntax)
const quasarVarsImportRe = /@import\s+['"].*quasar\/src\/css\/variables\.sass['"]\s*;?\s*\n/

/**
 * Collect all component override files from a directory.
 * Returns a map of component name → file path.
 */
function collectComponentOverrides(dir: string): Map<string, string> {
  const overrides = new Map<string, string>()
  if (!existsSync(dir)) return overrides

  for (const file of readdirSync(dir)) {
    if (/\.(scss|sass)$/.test(file)) {
      const name = basename(file).replace(/\.(scss|sass)$/, '')
      overrides.set(name, resolve(dir, file))
    }
  }
  return overrides
}

export function freshPaint(options: FreshPaintOptions): VitePlugin {
  let appDir: string
  let userThemeBaseDir: string
  let hasEverMatchedQuasarImport = false

  // Theme variable import paths (set in configResolved)
  let themeImports: string[] = []

  // All component override files in order (appended to Quasar's main CSS entry)
  let allComponentOverrideFiles: string[] = []

  // Base theme files — array of paths, one per theme (appended to index.sass)
  let baseThemeFiles: string[] = []

  return {
    name: 'vite:fresh-paint',
    enforce: 'pre',

    configResolved(config: any) {
      appDir = config.root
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
          themeImports.push(userPreVarsFile)
        }

        // 2. Auto-generated variables (if theme provides a generator)
        if (theme.generateVariables && existsSync(generatedVarsPath)) {
          themeImports.push(generatedVarsPath)
        }

        // 3. User variables (can reference generated tokens, overrides package vars with !default)
        const userVarsFile = resolveStyleFile(userThemeDir, 'variables')
        if (userVarsFile) {
          themeImports.push(userVarsFile)
        }

        // 4. Package theme variables
        const pkgVarsFile = resolveStyleFile(theme.dir, 'variables')
        if (pkgVarsFile) {
          themeImports.push(pkgVarsFile)
        }

        // 5. User post-variables (can reference everything, use hard assignments to override)
        const userPostVarsFile = resolveStyleFile(userThemeDir, 'variables.post')
        if (userPostVarsFile) {
          themeImports.push(userPostVarsFile)
        }

        // Collect component override files.
        // Per theme: user overrides replace package overrides (not both included).
        const pkgOverrides = collectComponentOverrides(resolve(theme.dir, 'components'))
        const userOverrides = collectComponentOverrides(resolve(userThemeDir, 'components'))

        const allComponentNames = new Set([...pkgOverrides.keys(), ...userOverrides.keys()])
        for (const name of allComponentNames) {
          const chosenPath = userOverrides.get(name) ?? pkgOverrides.get(name)
          if (chosenPath) {
            allComponentOverrideFiles.push(chosenPath)
          }
        }

        // Resolve base theme file (CSS custom properties, global theme styles).
        // User override replaces package default within this theme.
        const baseFile = resolveStyleFile(userThemeDir, 'base')
          ?? resolveStyleFile(theme.dir, 'base')
        if (baseFile) {
          baseThemeFiles.push(baseFile)
        }
      }
    },

    transform(code: string, id: string) {
      const cleanId = id.split('?')[0]

      // Only process .sass and .scss files — including Vue <style lang="scss"> blocks
      // where the query string contains lang.scss or lang.sass
      const query = id.includes('?') ? id.split('?')[1] : ''
      const isSassFile = /\.(sass|scss)$/.test(cleanId)
      const isVueSassStyle = query.includes('lang.scss') || query.includes('lang.sass')
      if (!isSassFile && !isVueSassStyle) {
        return null
      }

      const isSass = cleanId.endsWith('.sass') || (isVueSassStyle && query.includes('lang.sass'))
      let result = code

      // Job 1: Inject theme variables before Quasar's defaults
      const quasarMatch = quasarVarsImportRe.exec(result)
      if (quasarMatch) {
        hasEverMatchedQuasarImport = true

        if (themeImports.length > 0) {
          const imports = themeImports
            .map(p => isSass ? `@import '${p}'` : `@import '${p}';`)
            .join('\n')
          const insertAt = quasarMatch.index
          result = result.substring(0, insertAt) + imports + '\n' + result.substring(insertAt)
        }

        // Append component overrides and base theme files to Quasar's main
        // CSS entry. Override CSS comes after all original component CSS, so it
        // wins by source order. This works identically for both source mode
        // (src/css/index.sass) and dist mode (dist/quasar.sass).
        const isQuasarEntry = /quasar\/(src\/css\/index|dist\/quasar)\.sass$/.test(cleanId)
          || /components\//.test(code)

        if (isQuasarEntry) {
          if (allComponentOverrideFiles.length > 0) {
            const overrideImports = allComponentOverrideFiles
              .map(f => isSass ? `\n@import '${f}'` : `\n@import '${f}';`)
              .join('')
            result += overrideImports
          }
          if (baseThemeFiles.length > 0) {
            const baseImports = baseThemeFiles
              .map(f => isSass ? `\n@import '${f}'` : `\n@import '${f}';`)
              .join('')
            result += baseImports
          }
        }
      }

      if (result !== code) {
        return { code: result, map: null }
      }

      return null
    },

    buildEnd() {
      if (!hasEverMatchedQuasarImport) {
        console.warn(
          '[fresh-paint] Warning: No Sass files contained Quasar\'s variable import. '
          + 'This may indicate a plugin ordering issue — ensure freshPaint() is registered '
          + 'after Quasar\'s Vite plugin.'
        )
      }
    },
  }
}
