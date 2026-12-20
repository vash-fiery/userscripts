import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores(['dist', '.cloudflare']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: { globals: globals.browser },
  },
  {
    // shadcn/ui files export variants next to their components, and lib/
    // mixes hooks with helpers.
    files: ['src/components/ui/**', 'src/lib/**'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  {
    files: ['*.{js,ts}', 'tools/**', 'tests/**'],
    languageOptions: { globals: globals.node },
  },
  {
    // The userscripts run in Safari under Tampermonkey (GM_* globals).
    files: ['scripts/**/*.user.js', 'templates/**/*.user.js'],
    extends: [js.configs.recommended],
    languageOptions: {
      sourceType: 'script',
      globals: {
        ...globals.browser,
        ...globals.greasemonkey,
        hljs: 'readonly',
        js_beautify: 'readonly',
        css_beautify: 'readonly',
        html_beautify: 'readonly',
      },
    },
    rules: {
      'no-unused-vars': ['error', { caughtErrors: 'none' }],
    },
  },
]);
