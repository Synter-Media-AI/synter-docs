module.exports = {
  root: true,
  env: { node: true, es2022: true },
  parser: '@typescript-eslint/parser',
  parserOptions: { ecmaVersion: 2022, sourceType: 'module' },
  extends: ['eslint:recommended', 'plugin:@typescript-eslint/recommended'],
  ignorePatterns: ['dist/', 'node_modules/'],
  rules: {
    // TypeScript checks names, including Node's web-stream globals.
    'no-undef': 'off',
    // Polling/stream loops terminate via break or a thrown error.
    'no-constant-condition': ['error', { checkLoops: false }],
    // Match the web package's existing TypeScript lint policy.
    '@typescript-eslint/no-explicit-any': 'off',
    '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
  },
};
