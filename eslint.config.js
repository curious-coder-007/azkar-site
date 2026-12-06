import js from '@eslint/js';
import globals from 'globals';

// The browser scripts are plain <script> files, so their top level is global:
// the page markup calls these functions from inline handlers.
const pageGlobals = {
  POSTS: 'readonly',
  ARTICLES: 'readonly',
  isMail: 'readonly',
  CustomEvents: 'readonly',
  gtag: 'readonly'
};

export default [
  { ignores: ['dist/**', 'node_modules/**', '.cache/**'] },
  js.configs.recommended,
  {
    files: ['public/assets/js/**/*.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'script',
      globals: { ...globals.browser, ...pageGlobals }
    },
    rules: {
      // These files exist to be called from the page markup, so a function no
      // other script references is still in use.
      'no-unused-vars': ['error', { vars: 'local', args: 'after-used' }],
      // The scripts share one global scope: a file that defines a name another
      // file uses looks like a redeclaration to a per-file linter.
      'no-redeclare': 'off'
    }
  },
  {
    files: ['**/*.mjs', 'eslint.config.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: { ...globals.node }
    }
  }
];
