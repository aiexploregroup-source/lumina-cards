import react from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'

export default [
  {
    files: ['**/*.{js,jsx}'],
    ignores: ['dist/**', 'node_modules/**'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: {
        window: 'readonly', document: 'readonly', localStorage: 'readonly',
        navigator: 'readonly', Image: 'readonly', FileReader: 'readonly',
        Blob: 'readonly', URL: 'readonly', setTimeout: 'readonly',
        clearTimeout: 'readonly', requestAnimationFrame: 'readonly',
        console: 'readonly', Date: 'readonly', Math: 'readonly',
        JSON: 'readonly', Map: 'readonly', Set: 'readonly', Array: 'readonly',
        Object: 'readonly', Number: 'readonly', String: 'readonly',
        Promise: 'readonly', Error: 'readonly', RegExp: 'readonly',
        Intl: 'readonly',
      },
    },
    plugins: { react, 'react-hooks': reactHooks },
    settings: { react: { version: '18.3' } },
    rules: {
      ...react.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      'react/react-in-jsx-scope': 'off',
      'react/prop-types': 'off',
      // Copy text may contain apostrophes/quotes directly in JSX.
      'react/no-unescaped-entities': 'off',
      // Due-date selectors intentionally read the current time during render.
      'react-hooks/purity': 'off',
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
]
