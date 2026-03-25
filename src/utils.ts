import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * Resolve a style file by checking .scss first, then .sass.
 * Returns the absolute path of the first file found, or null.
 */
export function resolveStyleFile(dir: string, baseName: string): string | null {
  for (const ext of ['scss', 'sass']) {
    const file = resolve(dir, `${baseName}.${ext}`)
    if (existsSync(file)) return file
  }
  return null
}
