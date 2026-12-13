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
      // ---- the markdown island (packages/islands) --------------------------
      // Three aliases, one reason: the island is a SOURCE package that declares
      // its dependencies but has no node_modules of its own (a worktree may not
      // run an install, and a second physical copy of marked would BE the two
      // renderers this island exists to delete). So:
      //
      //   * the subpath resolves to the real source file — vitest resolves bare
      //     specifiers at bundle time, where tsconfig `paths` does not
      //     participate (tsconfig.json carries the same three mappings for the
      //     type check, and both marked+dompurify entries there are measured
      //     load-bearing: without them vue-tsc reports TS2307 on the island);
      //   * the island's two bare imports resolve to the copies THIS package
      //     installed, which are the same majors it declares.
      '@celestia-island/hikari-islands/markdown': resolve(__dirname, '../islands/markdown/index.ts'),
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
