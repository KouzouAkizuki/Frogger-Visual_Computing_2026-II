# Pruebas

Suite de pruebas del juego con el runner nativo de Node (`node:test`). No hace falta
instalar nada extra: todo corre con el Node ya instalado.

```bash
npm test              # suite completa (unitarias + integración)
npm run test:fast     # solo las marcadas con @fast (bordes y regresiones)
npm run test:unit     # solo test/unit/
npm run test:integration
npm run test:coverage # cobertura por archivo, con umbral mínimo
```

## Estructura

```
test/
  helpers/harness.js     # sandbox `vm` con stubs de p5.js y del navegador
  unit/                  # una unidad por archivo: lanes, frog, entities, storage
  integration/           # flujos que cruzan varios módulos: game, menu
scripts/coverage.mjs     # medición de cobertura por archivo
```

## El harness de sandbox

El juego son scripts clásicos (`<script src>`) que comparten un único ámbito global del
navegador. Para probarlos sin navegador, [`harness.js`](harness.js) carga los 9 archivos
de lógica en un contexto `vm` de Node, en el mismo orden que
[`frogger/index.html`](../frogger/index.html), sustituyendo lo que depende del navegador:

| Dependencia real | Stub del harness                               |
| ---------------- | ---------------------------------------------- |
| `createVector()` | vector con `add`/`mult`/`copy`                 |
| `p5.Vector.mult` | multiplicación equivalente                     |
| `image`/`rect`   | registran la llamada en `sandbox.llamadas`     |
| `Audio`          | clase que cuenta reproducciones                |
| `localStorage`   | mock en memoria (o uno que lanza, para fallos) |
| `Math.random`    | determinista (`() => 0`) salvo que se inyecte  |
| `loadImage`      | `{ width: 16, height: 16 }`                    |

Al final del carga se ejecutan `loadSprites()` y `loadSounds()`, que equivalen al
`preload()` de [`frogger/frogger.js`](../frogger/frogger.js).

### Acceso a los símbolos del juego

`const` y `class` declarados en los scripts viven en el **ámbito léxico global del
contexto**, no como propiedades del objeto sandbox. Por eso no se puede hacer
`sandbox.CELL`; hay que usar el puente `run()`:

```js
const s = createSandbox()
s.run('g = new Game()')
s.run('g.startGame()')
assert.equal(s.run('g.lives'), 3)
```

### Comparar estructuras creadas dentro del sandbox

Los objetos creados en el contexto `vm` pertenecen a **otro realm**: su `Array` no es el
`Array` de Node, así que `assert.deepStrictEqual` falla aunque la estructura coincida.
Para comparar listas se serializa:

```js
const igual = (a, b, msg) => assert.equal(JSON.stringify(a), JSON.stringify(b), msg)
```

## Convenciones

- Nombres de `describe`/`it` en español, describiendo la conducta esperada.
- La etiqueta **`@fast`** marca las pruebas de bordes y regresiones rápidas; permite
  filtrar con `npm run test:fast` y reutilizar el mismo criterio en los E2E de Playwright.
- Cada `createSandbox()` arranca con estado limpio: las pruebas son independientes y no
  comparten orden.
- Un `catch (e) {}` vacío se considera fallo de lint; los `catch` del código de producción
  llevan comentario explicando por qué se ignora el error.

## Cobertura

`npm run test:coverage` ejecuta la suite con `NODE_V8_COVERAGE` y combina los perfiles
para imprimir una tabla por archivo. El informe nativo de
`node --test --experimental-test-coverage` **no ve `frogger/*.js`** porque ese código se
carga dentro de un contexto `vm`, cuyo realm el reporter de Node no incluye; de ahí el
script propio.

El comando termina con código de salida 1 si algún archivo queda por debajo de su umbral
(`constants.js` y `storage.js` al 100 %, `entities.js` y `frog.js` al 90 %, `lanes.js` al
85 %, `game.js` al 75 %, `menu.js`/`sprites.js`/`audio.js` al 60 %).
