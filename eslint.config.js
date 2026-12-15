import eslint from '@eslint/js'
import { defineConfig } from 'eslint/config'
import tseslint from 'typescript-eslint'

export default defineConfig({
  files: ['**/*.ts'],
  extends: [
    eslint.configs.recommended,
    tseslint.configs.recommended
  ],
  rules: {
    'jsx-quotes': ['error', 'prefer-double'],

    'max-len': [
      'error',
      {
        code: 120,
        ignoreUrls: true
      }
    ],

    '@typescript-eslint/no-explicit-any': 'off',

    'no-cond-assign': 'off',

    'no-useless-assignment': 'off',

    'no-trailing-spaces': 'error',

    'no-unused-vars': 'off',
    '@typescript-eslint/no-unused-vars': [
      'error',
      {
        args: 'all',
        argsIgnorePattern: '^_',
        caughtErrors: 'all',
        caughtErrorsIgnorePattern: '^_',
        destructuredArrayIgnorePattern: '^_',
        varsIgnorePattern: '^_',
        ignoreRestSiblings: true
      }
    ],

    semi: ['error', 'never']
  }
})
