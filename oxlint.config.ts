import loguxOxlintConfig from '@logux/oxc-configs/lint'
import { defineConfig } from 'oxlint'

export default defineConfig({
  extends: [loguxOxlintConfig],
  ignorePatterns: ['dist/', 'storybook-static/'],
  rules: {
    'prefer-let/prefer-let': ['error', { forceUpperCaseConst: false }]
  },
  overrides: [
    {
      files: ['**/*.ts'],
      rules: {
        'typescript/no-base-to-string': 'off',
        'typescript/no-floating-promises': 'off',
        'typescript/no-unsafe-assignment': 'off',
        'typescript/no-unsafe-type-assertion': 'off',
        'typescript/prefer-promise-reject-errors': 'off'
      }
    },
    {
      files: ['**/*.test.ts'],
      rules: {
        'typescript/no-misused-spread': 'off',
        'typescript/only-throw-error': 'off'
      }
    },
    {
      files: ['scripts/*.ts'],
      rules: {
        'typescript/no-unsafe-call': 'off',
        'typescript/no-unsafe-member-access': 'off'
      }
    }
  ]
})
