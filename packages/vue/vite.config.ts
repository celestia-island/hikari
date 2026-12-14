import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import { resolve } from 'path'

export default defineConfig({
  plugins: [vue(), vueJsx()],
  base: '/',
  test: {
    environment: 'happy-dom',
  },
  resolve: {
    alias: {
      '@celestia-island/hikari': resolve(__dirname, 'src'),
      // The island's two bare imports resolve to the copies THIS package
      // installed. The island lives at `src/islands/markdown`, under the same
      // package root as every other source file, so a RELATIVE import reaches
      // it in any consumer's build; only its LIBRARY dependencies need a
      // mapping, and only because they are resolved from here (the copies the
      // repo installed) rather than from the island's own directory.
      marked: resolve(__dirname, 'node_modules/marked'),
      dompurify: resolve(__dirname, 'node_modules/dompurify'),
      // Cross-package contract tests import packages/default_theme sources,
      // whose peer deps (lucide-vue-next) resolve against THIS package's
      // install — the alias pins them to the same physical copy the vue
      // package itself uses, so module identity stays one instance.
      'lucide-vue-next': resolve(__dirname, 'node_modules/lucide-vue-next'),
      'vue': 'vue/dist/vue.esm-bundler.js',
      // @vitejs/plugin-vue-jsx injects its SSR register glue as a virtual
      // import ("/__vue-jsx-ssr-register-helper"). Vitest evaluates that
      // virtual module with a context whose require() is built from the id
      // as a file URL, and the rootless URL (no drive letter) throws on
      // Windows — killing every node-environment SSR suite before a single
      // test runs (hikari#1058). Serving a real file instead makes the
      // module context a normal path; see
      // src/test-utils/vueJsxSsrRegisterHelper.ts for the mirrored body.
      '/__vue-jsx-ssr-register-helper': resolve(__dirname, 'src/test-utils/vueJsxSsrRegisterHelper.ts'),
    },
  },
  build: {
    outDir: resolve(__dirname, '../../target/docs'),
    emptyOutDir: true,
    cssCodeSplit: false,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        render: resolve(__dirname, 'render.html'),
      },
      output: {
        manualChunks: undefined,
        assetFileNames: 'assets/[name].[ext]',
        entryFileNames: 'assets/[name].js',
      },
    },
  },
})
