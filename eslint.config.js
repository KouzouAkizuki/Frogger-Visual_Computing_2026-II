import js from '@eslint/js'
import globals from 'globals'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

// El juego carga sus scripts como <script src="..."> clásicos en el orden de
// frogger/index.html: todos los archivos comparten UN único scope global de navegador,
// pero ESLint audita cada archivo por separado (no ve el resto de los archivos).
// Por eso se declaran como globals los símbolos definidos en los otros archivos de
// frogger/: constants.js (CELL, ROW_POINT, …), sprites.js (drawText, SPRITES, …), etc.
//
// `npm run lint` los declara y apaga no-redeclare/no-undef (ver el bloque de frogger/).
// Este archivo (eslint.config.js) SÍ se audita: aquí los mismos símbolos se declaran como
// globals del módulo, de modo que no-undef sí sigue activo para el código de tooling
// (test/, scripts/) que vendrá en las etapas 4 y 6.
const FROGGER_DIR = 'frogger'
const DECL_RE = /^(?:export\s+)?(?:async\s+)?(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/gm

function collectProjectGlobals() {
  const out = {}
  for (const file of readdirSync(FROGGER_DIR, { withFileTypes: true })) {
    if (!file.isFile() || !file.name.endsWith('.js')) continue
    const src = readFileSync(path.join(FROGGER_DIR, file.name), 'utf8')
    for (const [, name] of src.matchAll(DECL_RE)) out[name] = 'readonly'
  }
  return out
}

export default [
  {
    ignores: ['frogger/libraries/**', 'node_modules/**', 'coverage/**', 'dist/**'],
  },
  js.configs.recommended,
  {
    files: ['frogger/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'script',
      globals: {
        ...globals.browser,
        ...globals.es2021,
        p5: 'readonly', createVector: 'readonly', image: 'readonly', rect: 'readonly',
        noStroke: 'readonly', fill: 'readonly', push: 'readonly', pop: 'readonly',
        background: 'readonly', translate: 'readonly', floor: 'readonly', nf: 'readonly',
        loadImage: 'readonly', createCanvas: 'readonly', frameRate: 'readonly',
        pixelDensity: 'readonly', noSmooth: 'readonly', windowWidth: 'readonly',
        windowHeight: 'readonly', UP_ARROW: 'readonly', DOWN_ARROW: 'readonly',
        LEFT_ARROW: 'readonly', RIGHT_ARROW: 'readonly', ENTER: 'readonly',
        key: 'readonly', keyCode: 'readonly', setup: 'readonly', draw: 'readonly',
        preload: 'readonly', keyPressed: 'readonly', windowResized: 'readonly',
      },
    },
    rules: {
      'no-redeclare': 'off',
      'no-global-assign': 'off',
      'no-undef': 'off',
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      'no-shadow': 'warn',
      eqeqeq: ['warn', 'smart'],
    },
  },
  {
    files: ['eslint.config.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.node,
        ...collectProjectGlobals(),
      },
    },
  },
  {
    files: ['test/**/*.js', 'scripts/**/*.js', 'scripts/**/*.mjs'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.node },
    },
  },
  {
    files: ['test/e2e/**/*.js', 'playwright.config.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.node, ...globals.browser },
    },
    rules: {
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    },
  },
]