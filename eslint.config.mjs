// ESLint flat config. Prettier owns formatting, so only correctness rules.
import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['scripts/', '_site/', 'node_modules/'] },
  js.configs.recommended,
  {
    // Userscript sources: esbuild bundles them, so they may import modules.
    files: ['src/**/*.js', 'templates/**/*.js'],
    languageOptions: {
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.greasemonkey,
        // Loaded by @require in raw-code-highlighter.
        hljs: 'readonly',
        js_beautify: 'readonly',
        css_beautify: 'readonly',
        html_beautify: 'readonly',
      },
    },
  },
  {
    // The website's script, loaded as a classic deferred script.
    files: ['site/**/*.js'],
    languageOptions: { sourceType: 'script', globals: globals.browser },
  },
  {
    files: ['tools/**/*.mjs', 'eslint.config.mjs'],
    languageOptions: { globals: globals.node },
  },
];
