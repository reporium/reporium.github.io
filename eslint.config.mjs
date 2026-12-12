import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import astro from 'eslint-plugin-astro';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  { ignores: ['dist/**', '.astro/**'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  astro.configs.recommended,
  {
    files: ['*.mjs', 'scripts/**/*.mjs', 'tests/**/*'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['src/scripts/**/*.ts', 'src/**/*.astro/*.js', 'src/**/*.astro/*.ts'],
    languageOptions: { globals: globals.browser },
  },
]);
