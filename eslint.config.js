import globals from 'globals';
// Only real mistakes: names that do not exist, imports nobody uses.
export default [
  { files: ['valley/src/**/*.js'], languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: globals.browser }, rules: { 'no-undef': 'error', 'no-unused-vars': ['error', { args: 'none', varsIgnorePattern: '^_', caughtErrors: 'none' }], 'no-dupe-keys': 'error', 'no-const-assign': 'error' } },
];
