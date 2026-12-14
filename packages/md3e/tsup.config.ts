import { cp } from 'node:fs/promises'
import { defineConfig } from 'tsup'

export default defineConfig({
    entry: {
      index: 'src/index.ts',
      palette: 'src/palette.ts',
      'theme/boot': 'src/theme/boot.ts',
      'boot/components': 'src/boot/components.ts',
      'components/index': 'src/components/index.ts',
      'components/Md3eBtn': 'src/components/Md3eBtn.ts',
      'components/Md3eBtnGroup': 'src/components/Md3eBtnGroup.ts',
      'components/Md3eFab': 'src/components/Md3eFab.ts',
      'components/Md3eFabAction': 'src/components/Md3eFabAction.ts',
      'components/Md3eToolbar': 'src/components/Md3eToolbar.ts',
      'components/Md3eSlider': 'src/components/Md3eSlider.ts',
    },
    format: ['esm', 'cjs'],
    outDir: 'dist',
    dts: { resolve: ['ok-material-colors'] },
    clean: true,
    shims: true,
    sourcemap: true,
    noExternal: ['@quasar-repaint/material-color-utilities', 'ok-material-colors'],
    external: ['vue', 'quasar', 'quasar/wrappers'],
    async onSuccess() {
      // Copy stylesheet assets after the single JS/declaration build, including watch rebuilds.
      await cp('src/theme', 'dist/theme', { recursive: true, filter: source => !source.endsWith('.ts') })
    },
})
