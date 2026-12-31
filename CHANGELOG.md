# Changelog

Todos los cambios notables de este proyecto se documentan en este archivo.
El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el
versionado sigue [SemVer](https://semver.org/lang/es/).

## [Unreleased]

### Added

- Suite de pruebas con el runner nativo de Node (`node:test`): 156 casos unitarios e
  de integración, con un harness de sandbox `vm` que carga la lógica del juego sin
  navegador (`test/helpers/harness.js`).
- `npm run test:coverage` con umbral mínimo por archivo
  ([`scripts/coverage.mjs`](scripts/coverage.mjs)); el informe nativo de Node no ve el
  código cargado en un contexto `vm`.
- Etiquetas `@fast` en las pruebas de bordes y regresiones, filtrables con
  `npm run test:fast`.
- Documentación de las pruebas en [`test/README.md`](test/README.md).
- (próximas entradas: rana hembra, niveles 2+, pausa y silenciar)

### Fixed

- Comentario explicativo en el `catch` de `saveHighScore()`, que ESLint señalaba como
  bloque vacío sin documentar.

## [1.0.0] - 2026-12-30

### Added

- Primer nivel completo y jugable: 13 filas, 5 metas, mosca bonus, tortugas que se hunden.
- Pantalla de título con menú (JUGAR / CREDITOS / DOCUMENTACION) y cursor-rana.
- HUD con 1-UP, HI-SCORE, vidas y barra de tiempo con aviso.
- Puntuación del arcade: filas, metas, bonus de tiempo, mosca, vida extra a 1000 puntos.
- Récord persistente en `localStorage`.
- Música y efectos de sonido con `<audio>` nativo.
- Documentación: tablero, arquitectura, reglas y decisiones de diseño.
