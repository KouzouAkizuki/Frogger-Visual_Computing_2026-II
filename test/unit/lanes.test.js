// Lane.validatePattern().
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { createSandbox, capturarError } from '../helpers/harness.js'

const COLS = 14

const igual = (a, b, msg) => assert.equal(JSON.stringify(a), JSON.stringify(b), msg)

describe('Lane.validatePattern', () => {
  test('@fast acepta los patrones reales del nivel (LANES de game.js)', () => {
    const s = createSandbox()
    const error = capturarError(() =>
      s.run('for (let row = 0; row < LANES.length; row++) LANES[row].build(row)'),
    )
    assert.equal(error, null, `el nivel real debe construir sin errores: ${error?.message}`)
  })

  test('@fast detecta el solape a través del wrap', () => {
    const s = createSandbox()
    const error = capturarError(() =>
      s.run(`new Lane().validatePattern(18, [{ x: 0, w: 4 }, { x: 15, w: 4 }])`),
    )
    assert.ok(error, 'debe lanzar por solape tras el wrap')
    assert.match(error.message, /se sale de la pista o se solapa/)
  })

  test('@fast exige loopCells >= COLS + entidad más ancha', () => {
    const s = createSandbox()
    assert.equal(s.run('COLS'), COLS)

    const error = capturarError(() => s.run(`new Lane().validatePattern(14, [{ x: 0, w: 4 }])`))
    assert.ok(error, 'debe lanzar si loopCells < COLS + w')
    assert.match(error.message, /loopCells/)
  })

  test('@fast rechaza una entidad fuera de pista (x >= loopCells)', () => {
    const s = createSandbox()
    const error = capturarError(() => s.run(`new Lane().validatePattern(18, [{ x: 18, w: 2 }])`))
    assert.ok(error, 'debe lanzar si x >= loopCells')
  })

  test('@fast rechaza una entidad con x negativa', () => {
    const s = createSandbox()
    const error = capturarError(() => s.run(`new Lane().validatePattern(18, [{ x: -1, w: 2 }])`))
    assert.ok(error, 'debe lanzar si x < 0')
  })

  test('acepta un patrón válido sin solapes', () => {
    const s = createSandbox()
    const error = capturarError(() =>
      s.run(`new Lane().validatePattern(20, [{ x: 0, w: 4 }, { x: 6, w: 4 }, { x: 12, w: 4 }])`),
    )
    assert.equal(error, null)
  })
})

describe('SafeLane', () => {
  test('devuelve OK y no muere a la rana', () => {
    const s = createSandbox()
    s.run('safe = new SafeLane(); safe.build(6); frog = new Frog(createVector(0, 0), CELL)')
    assert.equal(s.run('safe.checkFrog(frog)'), 'OK')
    assert.equal(s.run('safe.rideFor(frog)'), null)
    assert.equal(s.run('safe.deathCause()'), 'ROAD')
    assert.equal(s.run('safe.takeBonus()'), 0)
  })
})

describe('HomeLane', () => {
  test('checkFrog devuelve HOME si la meta está libre y la llena', () => {
    const s = createSandbox()
    s.run('home = new HomeLane([0, 3, 6, 9, 12]); home.build(0)')
    const centerX = s.run('home.holeX(2) + CELL / 2')
    s.run(`frog = new Frog(createVector(${centerX} - CELL / 2, 0), CELL)`)
    assert.equal(s.run('home.checkFrog(frog)'), 'HOME')
    igual(s.run('home.filled'), [false, false, true, false, false])
  })

  test('devuelve DIE si la meta está llena', () => {
    const s = createSandbox()
    s.run('home = new HomeLane([0, 3, 6, 9, 12]); home.build(0)')
    const centerX = s.run('home.holeX(1) + CELL / 2')
    s.run(`frog = new Frog(createVector(${centerX} - CELL / 2, 0), CELL); home.filled[1] = true`)
    assert.equal(s.run('home.checkFrog(frog)'), 'DIE')
  })

  test('devuelve DIE si el centro cae en la pared (fuera de meta)', () => {
    const s = createSandbox()
    s.run('home = new HomeLane([0, 3, 6, 9, 12]); home.build(0)')

    s.run('frog = new Frog(createVector(-4, 0), CELL)')
    assert.equal(s.run('frog.centerX()'), 4)
    assert.equal(s.run('home.holeAt(frog.centerX())'), -1)
    assert.equal(s.run('home.checkFrog(frog)'), 'DIE')
  })

  test('devuelve WIN al llenar la última meta', () => {
    const s = createSandbox()
    s.run('home = new HomeLane([0, 3, 6, 9, 12]); home.build(0)')
    s.run('home.filled = [true, true, true, true, false]')
    const centerX = s.run('home.holeX(4) + CELL / 2')
    s.run(`frog = new Frog(createVector(${centerX} - CELL / 2, 0), CELL)`)
    assert.equal(s.run('home.checkFrog(frog)'), 'WIN')
  })

  test('holeAt encuentra la meta por el centro de la rana', () => {
    const s = createSandbox()
    s.run('home = new HomeLane([0, 3, 6, 9, 12]); home.build(0)')
    assert.equal(s.run('home.holeAt(home.holeX(0) + 1)'), 0)
    assert.equal(s.run('home.holeAt(home.holeX(3) + CELL)'), 3)
    assert.equal(s.run('home.holeAt(0)'), -1)
  })

  test('takeBonus entrega la bonus de la mosca una sola vez', () => {
    const s = createSandbox()
    s.run('home = new HomeLane([0, 3, 6, 9, 12]); home.build(0); home.bonus = FLY_POINTS')
    assert.equal(s.run('home.takeBonus()'), 200)
    assert.equal(s.run('home.takeBonus()'), 0)
  })

  test('checkFrog con la mosca en la meta asigna FLY_POINTS y la quita', () => {
    const s = createSandbox()
    s.run('home = new HomeLane([0, 3, 6, 9, 12]); home.build(0); home.flyHole = 2')
    const centerX = s.run('home.holeX(2) + CELL / 2')
    s.run(`frog = new Frog(createVector(${centerX} - CELL / 2, 0), CELL)`)
    assert.equal(s.run('home.checkFrog(frog)'), 'HOME')
    assert.equal(s.run('home.bonus'), 200)
    assert.equal(s.run('home.flyHole'), -1)
  })

  test('build() reinicia metas, bonus y mosca (estado limpio entre partidas)', () => {
    const s = createSandbox()
    s.run('home = new HomeLane([0, 3, 6, 9, 12]); home.build(0)')
    s.run('home.filled = [true, true, true, true, true]; home.bonus = 200; home.flyHole = 3')
    s.run('home.build(0)')
    igual(s.run('home.filled'), [false, false, false, false, false])
    assert.equal(s.run('home.bonus'), 0)
    assert.equal(s.run('home.flyHole'), -1)
  })
})

describe('RoadLane', () => {
  test('checkFrog devuelve DIE si la hitbox toca un carro', () => {
    const s = createSandbox()
    s.run('road = new RoadLane(1, 0.9, 16, [{ x: 3, w: 1 }], "car_white"); road.build(8)')
    const vehiculoX = s.run('road.entities[0].position.x')
    s.run(`frog = new Frog(createVector(${vehiculoX}, 8 * CELL), CELL)`)
    assert.equal(s.run('road.checkFrog(frog)'), 'DIE')
  })

  test('checkFrog devuelve OK si no hay carro encima', () => {
    const s = createSandbox()
    s.run('road = new RoadLane(1, 0.9, 16, [{ x: 3, w: 1 }], "car_white"); road.build(8)')
    s.run('frog = new Frog(createVector(0, 8 * CELL), CELL)')
    assert.equal(s.run('road.checkFrog(frog)'), 'OK')
  })

  test('la hitbox con margen 2 no toca un carro pegado', () => {
    const s = createSandbox()
    s.run('road = new RoadLane(1, 0.9, 16, [{ x: 3, w: 1 }], "car_white"); road.build(8)')
    const vehiculoX = s.run('road.entities[0].position.x')

    s.run(`frog = new Frog(createVector(${vehiculoX} + CELL, 8 * CELL), CELL)`)
    assert.equal(s.run('road.checkFrog(frog)'), 'OK')
  })

  test('deathCause es ROAD', () => {
    const s = createSandbox()
    s.run('road = new RoadLane(1, 0.9, 16, [{ x: 3, w: 1 }], "car_white")')
    assert.equal(s.run('road.deathCause()'), 'ROAD')
  })
})

describe('RiverLane', () => {
  test('checkFrog devuelve OK sobre un tronco y DIE en el agua', () => {
    const s = createSandbox()
    s.run('river = new RiverLane(1, 0.35, 18, [{ x: 0, w: 4 }]); river.build(1)')
    const logX = s.run('river.entities[0].position.x')
    s.run(`sobre = new Frog(createVector(${logX} + CELL, 1 * CELL), CELL)`)
    s.run(`agua = new Frog(createVector(${logX} + 4 * CELL + CELL, 1 * CELL), CELL)`)
    assert.equal(s.run('river.checkFrog(sobre)'), 'OK')
    assert.equal(s.run('river.checkFrog(agua)'), 'DIE')
  })

  test('rideFor devuelve el tronco que lleva a la rana', () => {
    const s = createSandbox()
    s.run('river = new RiverLane(1, 0.35, 18, [{ x: 0, w: 4 }]); river.build(1)')
    const logX = s.run('river.entities[0].position.x')
    s.run(`frog = new Frog(createVector(${logX} + CELL, 1 * CELL), CELL)`)
    assert.notEqual(s.run('river.rideFor(frog)'), null)
    assert.equal(s.run('river.rideFor(frog).entity_width'), 64)
  })

  test('deathCause es WATER', () => {
    const s = createSandbox()
    s.run('river = new RiverLane(1, 0.35, 18, [{ x: 0, w: 4 }])')
    assert.equal(s.run('river.deathCause()'), 'WATER')
  })

  test('el patrón puede cambiar la plataforma a DivingTurtle', () => {
    const s = createSandbox()
    s.run(
      'river = new RiverLane(-1, 0.45, 17, [{ x: 0, w: 2 }, { x: 4, w: 2, Platform: DivingTurtle }], Turtle); river.build(2)',
    )
    assert.equal(s.run('river.entities[0].constructor.name'), 'Turtle')
    assert.equal(s.run('river.entities[1].constructor.name'), 'DivingTurtle')
  })

  test('las entidades se colocan en su fila y respetan el wrap', () => {
    const s = createSandbox()

    s.run('river = new RiverLane(1, 0.35, 18, [{ x: 17, w: 4 }]); river.build(3)')
    assert.equal(s.run('river.entities[0].position.x'), -16)
    assert.equal(s.run('river.entities[0].position.y'), 3 * 16)
    assert.equal(s.run('river.entities[0].loopLength'), 288)

    s.run('river2 = new RiverLane(1, 0.35, 18, [{ x: 4, w: 4 }]); river2.build(4)')
    assert.equal(s.run('river2.entities[0].position.x'), 64)
  })
})
