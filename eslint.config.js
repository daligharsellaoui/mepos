// ============================================================
// mePOS Platform — Root ESLint Configuration (Flat Config)
// ============================================================
// Covers all workspaces: apps/mepos-stock, apps/mepos-caisse, packages/*
// Uses ESLint 9+ flat config format.

import js from '@eslint/js'
import globals from 'globals'
import pluginVue from 'eslint-plugin-vue'
import tseslint from 'typescript-eslint'
import eslintConfigPrettier from 'eslint-config-prettier'

export default [
  // ── Global ignores ──
  {
    ignores: ['**/dist/**', '**/node_modules/**', '**/coverage/**', '**/*.lock', '**/logs/**'],
  },

  // ── JS shared base rules ──
  {
    ...js.configs.recommended,
    files: ['**/*.{js,mjs}'],
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.es2021,
      },
    },
    rules: {
      ...js.configs.recommended.rules,
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      'no-console': ['warn', { allow: ['warn', 'error', 'info'] }],
    },
  },

  // ── TypeScript files ──
  ...tseslint.configs.recommended.map((config) => ({
    ...config,
    files: ['**/*.ts'],
    rules: {
      ...config.rules,
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/no-require-imports': 'off',
    },
  })),

  // ── Vue files ──
  ...pluginVue.configs['flat/recommended'].map((config) => ({
    ...config,
    files: ['**/*.vue'],
    rules: {
      ...config.rules,
      'vue/multi-word-component-names': 'off',
      'vue/no-unused-components': 'warn',
      'vue/no-v-html': 'off',
      'vue/require-default-prop': 'off',
      'vue/max-attributes-per-line': 'off',
      'vue/singleline-html-element-content-newline': 'off',
      'vue/html-self-closing': [
        'warn',
        {
          html: { void: 'always', normal: 'always', component: 'always' },
          svg: 'always',
          math: 'always',
        },
      ],
    },
  })),

  // ── Stock Frontend — allow console logging ──
  {
    files: ['apps/mepos-stock/frontend/**/*.{js,vue}'],
    rules: {
      'no-console': 'off',
    },
  },

  // ── Backend TypeScript — allow explicit any ──
  {
    files: ['apps/mepos-stock/backend/**/*.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },

  // ── Shared packages — relaxed rules ──
  {
    files: ['packages/**/*.{js,ts}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      'no-console': 'off',
    },
  },

  // ── Disable rules that conflict with Prettier ──
  eslintConfigPrettier,
]
