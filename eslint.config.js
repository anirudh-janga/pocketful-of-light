import globals from 'globals';
import ts from 'typescript-eslint';
// Only real mistakes: names that do not exist, things nobody uses, and types left open.
const unused = ['error', { args: 'none', varsIgnorePattern: '^_', caughtErrors: 'none' }];
export default ts.config(
  {
    files: ['src/**/*.ts', 'studio/**/*.ts', 'test/**/*.ts'], extends: [ts.configs.recommended],
    rules: { '@typescript-eslint/no-unused-vars': unused, '@typescript-eslint/no-non-null-assertion': 'off' },
  },
  {
    files: ['legacy/**/*.js'], languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: globals.browser },
    rules: { 'no-undef': 'error', 'no-unused-vars': unused, 'no-dupe-keys': 'error', 'no-const-assign': 'error' },
  },
);
