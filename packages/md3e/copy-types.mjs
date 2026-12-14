// tsup's declaration build clears existing .d.ts files, so this runs after it.
// global.d.ts is hand-written so its `declare module 'vue'` augmentation ships verbatim.
import { copyFile } from 'node:fs/promises'

await copyFile('src/components/global.d.ts', 'dist/components/global.d.ts')
