import { defineConfig } from '#q-app';
import { freshPaint } from '@inscriva/q2-fresh-paint-core';
import { md3eTheme } from '@inscriva/q2-fresh-paint-md3e';

export default defineConfig(() => ({
  boot: ['~@inscriva/q2-fresh-paint-md3e/boot'],
  css: ['app.scss'],
  extras: ['material-icons'],
  build: {
    vueRouterMode: 'history',
    vitePlugins: [freshPaint({ themes: [md3eTheme()] })],
  },
  devServer: { open: false, host: '127.0.0.1', port: 4173 },
  framework: { plugins: ['Dialog', 'Notify'] },
}));
