# Guía de contribución

## Cómo contribuir

1. Haz fork del repositorio y crea una rama a partir de `main`:
   `git checkout -b feat/mi-mejora`.
2. Sigue las convenciones de estilo (Prettier + ESLint): `npm run format` antes de abrir el PR.
3. Añade o actualiza pruebas si tocas lógica de juego.
4. Abre un pull request contra `main`. El CI (lint, pruebas, integridad de assets) debe pasar.

## Convenciones

- Mensajes de commit en estilo conmutable: `feat:`, `fix:`, `docs:`, `chore:`, `test:`, `refactor:`.
- Estilo de código: 2 espacios de indentación, comillas simples en JS, sin punto y coma al
  final de línea (el estilo actual del proyecto).
- El orden de carga de scripts en `frogger/index.html` es obligatorio (ver `docs/ARQUITECTURA.md`).
- No introducir dependencias de runtime; el juego debe seguir funcionando como sitio estático.

## Documentación

- `docs/` es la fuente de verdad del diseño: TABLERO.md, ARQUITECTURA.md, REGLAS.md, DISEÑO.md.
- Todo cambio de reglas o del tablero debe reflejarse en esos documentos en el mismo PR.

## Pruebas

- Unitarias e integración: `npm test` (Node 20+, `node:test`).
- E2E: `npm run e2e` (Playwright).
- Cobertura: `npm run test:coverage`.
