import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

// Layer rules from docs/ARCHITECTURE.md. Each block lists what a folder may NOT import.
const restrict = (patterns) => ({ 'no-restricted-imports': ['error', { patterns }] })

const react = { group: ['react', 'react-dom', 'react/*', 'next', 'next/*'], message: 'This layer must not depend on React or Next.' }
const server = { group: ['@/server', '@/server/*'], message: 'server/ is server-only; go through /api.' }
const ui = { group: ['@/features/*', '@/components/*', '@/app/*'], message: 'Lower layers never import UI.' }

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_' },
      ],
      'react/function-component-definition': ['error', { namedComponents: 'arrow-function', unnamedComponents: 'arrow-function' }],
    },
  },
  {
    files: ['src/domain/**'],
    rules: restrict([
      react,
      server,
      ui,
      { group: ['@/data/*', '@/sync/*', '@/lib/*', 'dexie', 'dexie-*'], message: 'domain/ is pure: no app, storage or browser code.' },
    ]),
  },
  {
    files: ['src/data/**', 'src/sync/**'],
    rules: restrict([react, server, ui]),
  },
  {
    files: ['src/features/*/components/**'],
    rules: restrict([server, { group: ['dexie', 'dexie-*', '@/data/*', '@/sync/*'], message: 'Components go through hooks.' }]),
  },
  {
    files: ['src/features/**', 'src/components/**', 'src/lib/**'],
    rules: restrict([server]),
  },
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts', 'mocks/**', 'docs/**', 'supabase/**']),
])
