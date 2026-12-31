// Ciclo de las tortugas que se hunden y el wrap de MovingEntity.
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { createSandbox } from '../helpers/harness.js'

function tortuga(s, age) {
  s.run(
    `t = new DivingTurtle(createVector(0, 0), 2 * CELL, CELL, 0.4, createVector(1, 0), 17 * CELL)`,
  )
  s.run(`t.age = ${age}`)
  return s
}

describe('DivingTurtle.diveLevel — ciclo completo', () => {
  test('@fast age = 0 devuelve nivel 0 (a flote)', () => {
    const s = tortuga(createSandbox(), 0)
    assert.equal(s.run('t.diveLevel()'), 0)
    assert.equal(s.run('t.isUnder()'), false)
  })

  test('@fast permanece a flote durante TURTLE_SURFACE_FRAMES', () => {
    const s = createSandbox()
    const surface = s.run('TURTLE_SURFACE_FRAMES')
    assert.equal(surface, 240)
    for (const age of [1, 100, 239]) {
      tortuga(s, age)
      assert.equal(s.run('t.diveLevel()'), 0, `age ${age} debe seguir a flote`)
    }
  })

  test('@fast age = TURTLE_SURFACE_FRAMES empieza la inmersión', () => {
    const s = tortuga(createSandbox(), 240)
    assert.equal(s.run('t.diveLevel()'), 1)
    assert.equal(s.run('t.isUnder()'), false)
  })

  test('la inmersión recorre los 2 sprites de hundimiento', () => {
    const s = createSandbox()
    for (const [t, esperado] of [
      [0, 1],
      [29, 1],
      [30, 2],
      [59, 2],
    ]) {
      tortuga(s, 240 + t)
      assert.equal(s.run('t.diveLevel()'), esperado, `t = ${t}`)
    }
  })

  test('@fast age = SURFACE + DIVE devuelve TURTLE_UNDER (bajo el agua)', () => {
    const s = tortuga(createSandbox(), 240 + 60)
    assert.equal(s.run('t.diveLevel()'), s.run('TURTLE_UNDER'))
    assert.equal(s.run('TURTLE_UNDER'), 3)
    assert.equal(s.run('t.isUnder()'), true)
  })

  test('permanece bajo el agua TURTLE_UNDER_FRAMES', () => {
    const s = createSandbox()
    const desde = 240 + 60
    for (const t of [0, 45, 89]) {
      tortuga(s, desde + t)
      assert.equal(s.run('t.diveLevel()'), 3, `t = ${t}`)
    }
    tortuga(s, desde + 90)
    assert.notEqual(s.run('t.diveLevel()'), 3)
  })

  test('@fast tras TURTLE_UNDER sale (surgencia) y decrece hasta 0', () => {
    const s = createSandbox()
    const desde = 240 + 60 + 90
    for (const [t, esperado] of [
      [0, 2],
      [29, 2],
      [30, 1],
      [59, 1],
    ]) {
      tortuga(s, desde + t)
      assert.equal(s.run('t.diveLevel()'), esperado, `t = ${t}`)
    }
  })

  test('el ciclo es periódico (vuelve a nivel 0 al completarse)', () => {
    const s = createSandbox()
    const ciclo = s.run('TURTLE_SURFACE_FRAMES + 2 * TURTLE_DIVE_FRAMES + TURTLE_UNDER_FRAMES')
    assert.equal(ciclo, 240 + 120 + 90)
    tortuga(s, ciclo)
    assert.equal(s.run('t.diveLevel()'), 0)
    tortuga(s, ciclo + 100)
    assert.equal(s.run('t.diveLevel()'), 0)
    tortuga(s, 2 * ciclo + 100)
    assert.equal(s.run('t.diveLevel()'), 0)
  })
})

describe('DivingTurtle — tabla DIVE_SEGMENTS (R-6)', () => {
  test('@fast la tabla declara los 4 tramos con sus frames', () => {
    const s = createSandbox()
    const resumen = [...s.run(`DIVE_SEGMENTS.map((seg) => seg.frames())`)]
    assert.deepEqual(resumen, [
      s.run('TURTLE_SURFACE_FRAMES'),
      s.run('TURTLE_DIVE_FRAMES'),
      s.run('TURTLE_UNDER_FRAMES'),
      s.run('TURTLE_DIVE_FRAMES'),
    ])
  })

  test('la suma de los tramos es el ciclo completo', () => {
    const s = createSandbox()
    const ciclo = s.run('DIVE_SEGMENTS.reduce((total, seg) => total + seg.frames(), 0)')
    assert.equal(
      ciclo,
      s.run('TURTLE_SURFACE_FRAMES + 2 * TURTLE_DIVE_FRAMES + TURTLE_UNDER_FRAMES'),
    )
  })

  test('@fast los límites de tramo coinciden con la versión anterior', () => {
    const s = createSandbox()
    const surface = s.run('TURTLE_SURFACE_FRAMES')
    const dive = s.run('TURTLE_DIVE_FRAMES')
    const under = s.run('TURTLE_UNDER_FRAMES')
    const steps = s.run('TURTLE_DIVE_SPRITES.length')
    const bajoAgua = s.run('TURTLE_UNDER')

    for (const [seg, t] of [
      [0, 0],
      [0, surface - 1],
      [1, 0],
      [1, dive - 1],
      [2, 0],
      [2, under - 1],
      [3, 0],
      [3, dive - 1],
    ]) {
      const nivel = s.run(`DIVE_SEGMENTS[${seg}].level(${t}, ${steps})`)
      const esperado =
        seg == 0
          ? 0
          : seg == 1
            ? 1 + Math.floor((t * steps) / dive)
            : seg == 2
              ? bajoAgua
              : steps - Math.floor((t * steps) / dive)
      assert.equal(nivel, esperado, `segmento ${seg}, t=${t}`)
    }
  })

  test('diveLevel recorre la tabla entera en una partida larga', () => {
    const s = createSandbox()
    const ciclo = s.run('DIVE_SEGMENTS.reduce((total, seg) => total + seg.frames(), 0)')
    const vistos = new Set()
    for (let age = 0; age < ciclo; age++) {
      tortuga(s, age)
      vistos.add(s.run('t.diveLevel()'))
    }
    assert.deepEqual(
      [...vistos].sort((a, b) => a - b),
      [0, 1, 2, s.run('TURTLE_UNDER')],
    )
  })
})

describe('DivingTurtle.carries', () => {
  test('@fast no lleva a la rana cuando está bajo el agua', () => {
    const s = createSandbox()
    tortuga(s, 300)
    assert.equal(s.run('t.isUnder()'), true)
    s.run('f = new Frog(createVector(t.position.x + CELL, 0), CELL)')
    assert.equal(s.run('t.carries(f)'), false)
  })

  test('sí lleva a la rana cuando está a flote y encima', () => {
    const s = createSandbox()
    tortuga(s, 0)
    s.run('f = new Frog(createVector(t.position.x + CELL, 0), CELL)')
    assert.equal(s.run('t.carries(f)'), true)
  })

  test('no lleva si el centro de la rana está fuera del tronco', () => {
    const s = createSandbox()
    tortuga(s, 0)
    s.run('f = new Frog(createVector(32, 0), CELL)')
    assert.equal(s.run('f.centerX()'), 40)
    assert.equal(s.run('t.carries(f)'), false)
  })

  test('Turtle (no DivingTurtle) siempre lleva si el centro cae dentro', () => {
    const s = createSandbox()
    s.run('t = new Turtle(createVector(0, 0), 4 * CELL, CELL, 0.4, createVector(1, 0), 18 * CELL)')
    s.run('f = new Frog(createVector(CELL, 0), CELL)')
    assert.equal(s.run('t.carries(f)'), true)
  })
})

describe('MovingEntity.keepInBounds — wrap', () => {
  test('@fast con dirección +1 resta loopLength al superar BOARD_W', () => {
    const s = createSandbox()
    s.run('e = new MovingEntity(createVector(0, 0), CELL, CELL, 1, createVector(1, 0), 100)')
    s.run('e.position.x = BOARD_W')
    s.run('e.keepInBounds()')
    assert.equal(s.run('e.position.x'), s.run('BOARD_W - 100'))
  })

  test('@fast con dirección -1 suma loopLength al bajar de BOARD_W - loopLength', () => {
    const s = createSandbox()
    s.run('e = new MovingEntity(createVector(0, 0), CELL, CELL, 1, createVector(-1, 0), 100)')
    s.run('e.position.x = BOARD_W - 100 - 1')
    s.run('e.keepInBounds()')
    assert.equal(s.run('e.position.x'), s.run('BOARD_W - 1'))
  })

  test('no hace nada mientras está dentro de la pista visible', () => {
    const s = createSandbox()
    s.run('e = new MovingEntity(createVector(0, 0), CELL, CELL, 1, createVector(1, 0), 300)')
    s.run('e.position.x = 50')
    s.run('e.keepInBounds()')
    assert.equal(s.run('e.position.x'), 50)
  })

  test('update() aplica la velocidad, hace el wrap e incrementa age', () => {
    const s = createSandbox()
    s.run('e = new MovingEntity(createVector(0, 0), CELL, CELL, 0.5, createVector(1, 0), 100)')
    assert.equal(s.run('e.age'), 0)
    for (let i = 0; i < 10; i++) s.run('e.update()')
    assert.equal(s.run('e.position.x'), 5)
    assert.equal(s.run('e.age'), 10)
  })

  test('el wrap se produce al cruzar el borde con updates reales', () => {
    const s = createSandbox()
    s.run('e = new MovingEntity(createVector(220, 0), CELL, CELL, 4, createVector(1, 0), 100)')
    s.run('e.update()')
    assert.equal(s.run('e.position.x'), 224 - 100)
  })

  test('bounds() y cells() describen la entidad', () => {
    const s = createSandbox()
    s.run('e = new MovingEntity(createVector(10, 20), 32, 16, 1, createVector(1, 0), 100)')
    const b = s.run('e.bounds()')
    assert.equal(b.x, 10)
    assert.equal(b.y, 20)
    assert.equal(b.w, 32)
    assert.equal(b.h, 16)
    assert.equal(s.run('e.cells()'), 2)
  })
})

describe('Log.draw y Vehicle.draw', () => {
  test('Log dibuja izquierda, centro y derecha según el número de celdas', () => {
    const s = createSandbox()
    s.run('log = new Log(createVector(0, 0), 4 * CELL, CELL, 0.3, createVector(1, 0), 18 * CELL)')
    s.run('log.draw()')
    const dibujados = s.run('llamadas.length')
    assert.equal(dibujados >= 4, true)
  })

  test('Vehicle guarda el nombre del sprite', () => {
    const s = createSandbox()
    s.run(
      'v = new Vehicle(createVector(0, 0), CELL, CELL, 0.9, createVector(1, 0), 16 * CELL, "car_white")',
    )
    assert.equal(s.run('v.sprite'), 'car_white')
  })
})

describe('Turtle.draw', () => {
  test('elige el frame de animación según age', () => {
    const s = createSandbox()
    s.run('t = new Turtle(createVector(0, 0), CELL, CELL, 0.4, createVector(1, 0), 17 * CELL)')
    assert.equal(
      s.run('TURTLE_FRAMES[Math.floor(t.age / TURTLE_FRAME_TIME) % TURTLE_FRAMES.length]'),
      'turtle_1',
    )
    s.run('t.age = TURTLE_FRAME_TIME')
    assert.equal(
      s.run('TURTLE_FRAMES[Math.floor(t.age / TURTLE_FRAME_TIME) % TURTLE_FRAMES.length]'),
      'turtle_2',
    )
  })
})
