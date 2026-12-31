// Frog.move().
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { createSandbox } from '../helpers/harness.js'

const DIR = {
  up: 'DIRECTIONS[INPUT.UP]',
  down: 'DIRECTIONS[INPUT.DOWN]',
  left: 'DIRECTIONS[INPUT.LEFT]',
  right: 'DIRECTIONS[INPUT.RIGHT]',
}

function sandboxConRana(x = 0, y = 0) {
  const s = createSandbox()
  s.run(`frog = new Frog(createVector(${x}, ${y}), CELL)`)
  return s
}

describe('Frog.move — bordes del tablero', () => {
  test('@fast no sale por la izquierda', () => {
    const s = sandboxConRana(0, 100)
    assert.equal(s.run(`frog.move(${DIR.left})`), false)
    assert.equal(s.run('frog.position.x'), 0)
    assert.equal(s.run('frog.position.y'), 100)
  })

  test('@fast no sale por la derecha', () => {
    const s = sandboxConRana()
    const borde = s.run('BOARD_W - CELL')
    s.run(`frog.position.x = ${borde}`)
    assert.equal(s.run(`frog.move(${DIR.right})`), false)
    assert.equal(s.run('frog.position.x'), borde)
  })

  test('@fast no sale por arriba', () => {
    const s = sandboxConRana(100, 0)
    assert.equal(s.run(`frog.move(${DIR.up})`), false)
    assert.equal(s.run('frog.position.y'), 0)
  })

  test('@fast no sale por abajo', () => {
    const s = sandboxConRana()
    const borde = s.run('BOARD_H - CELL')
    s.run(`frog.position.y = ${borde}`)
    assert.equal(s.run(`frog.move(${DIR.down})`), false)
    assert.equal(s.run('frog.position.y'), borde)
  })

  test('el último movimiento válido hasta el borde sí se permite', () => {
    const s = sandboxConRana()
    s.run(`frog.position.x = ${s.run('BOARD_W - 2 * CELL')}; frog.jumpFrames = 0`)
    assert.equal(s.run(`frog.move(${DIR.right})`), true)
    assert.equal(s.run('frog.position.x'), s.run('BOARD_W - CELL'))
  })
})

describe('Frog.move — movimiento válido', () => {
  test('devuelve true, fija jumpFrames y facing', () => {
    const s = sandboxConRana(100, 100)
    assert.equal(s.run('frog.jumpFrames'), 0)
    assert.equal(s.run(`frog.move(${DIR.up})`), true)
    assert.equal(s.run('frog.position.y'), 84)
    assert.equal(s.run('frog.position.x'), 100)
    assert.equal(s.run('frog.facing'), 'up')
    assert.equal(s.run('frog.jumpFrames'), s.run('JUMP_FRAMES'))
    assert.equal(s.run('frog.isJumping()'), true)
  })

  test('facing correcto en las cuatro direcciones', () => {
    const s = sandboxConRana(100, 100)
    const casos = [
      [DIR.up, 'up'],
      [DIR.down, 'down'],
      [DIR.left, 'left'],
      [DIR.right, 'right'],
    ]
    for (const [dir, esperado] of casos) {
      s.run('frog.jumpFrames = 0')
      assert.equal(s.run(`frog.move(${dir})`), true)
      assert.equal(s.run('frog.facing'), esperado, `facing esperado ${esperado}`)
    }
  })

  test('@fast move() durante un salto devuelve false y no mueve', () => {
    const s = sandboxConRana(100, 100)
    s.run(`frog.move(${DIR.up})`)
    const y = s.run('frog.position.y')
    assert.equal(s.run('frog.isJumping()'), true)
    assert.equal(s.run(`frog.move(${DIR.left})`), false)
    assert.equal(s.run('frog.position.y'), y)
    assert.equal(s.run('frog.position.x'), 100)
  })

  test('@fast el salto termina tras JUMP_FRAMES updates', () => {
    const s = sandboxConRana(100, 100)
    s.run(`frog.move(${DIR.up})`)
    const frames = s.run('JUMP_FRAMES')
    for (let i = 0; i < frames; i++) s.run('frog.update()')
    assert.equal(s.run('frog.isJumping()'), false)
    assert.equal(s.run(`frog.move(${DIR.left})`), true)
  })

  test('una rana muerta no se mueve', () => {
    const s = sandboxConRana(100, 100)
    s.run(`frog.die('ROAD')`)
    assert.equal(s.run(`frog.move(${DIR.up})`), false)
    assert.equal(s.run('frog.position.y'), 100)
  })
})

describe('Frog.hitbox y geometría', () => {
  test('@fast hitbox con margen 2 reduce la caja 2 px por lado', () => {
    const s = sandboxConRana(50, 60)
    const caja = s.run('frog.hitbox()')
    assert.equal(caja.x, 52)
    assert.equal(caja.y, 62)
    assert.equal(caja.w, 12)
    assert.equal(caja.h, 12)
  })

  test('hitbox con margen 0 coincide con la celda completa', () => {
    const s = sandboxConRana(50, 60)
    const caja = s.run('frog.hitbox(0)')
    assert.equal(caja.x, 50)
    assert.equal(caja.w, 16)
  })

  test('hitbox con margen 4 deja una caja de 8 px', () => {
    const s = sandboxConRana(50, 60)
    const caja = s.run('frog.hitbox(4)')
    assert.equal(caja.x, 54)
    assert.equal(caja.w, 8)
    assert.equal(caja.h, 8)
  })

  test('centerX es el centro de la celda', () => {
    const s = sandboxConRana(50, 60)
    assert.equal(s.run('frog.centerX()'), 58)
  })

  test('row() devuelve la fila por el centro de la rana', () => {
    const s = sandboxConRana(0, 0)
    assert.equal(s.run('frog.row()'), 0)
    s.run('frog.position.y = CELL')
    assert.equal(s.run('frog.row()'), 1)
    s.run(`frog.position.y = BOARD_H - CELL`)
    assert.equal(s.run('frog.row()'), s.run('ROWS - 1'))
  })
})

describe('Frog.update y muerte', () => {
  test('update() decrementa jumpFrames hasta 0', () => {
    const s = sandboxConRana(100, 100)
    s.run(`frog.move(${DIR.up})`)
    assert.equal(s.run('frog.jumpFrames'), 6)
    s.run('frog.update()')
    assert.equal(s.run('frog.jumpFrames'), 5)
    s.run('frog.update()')
    assert.equal(s.run('frog.jumpFrames'), 4)
  })

  test('update() con ridingLog desplaza la rana con el tronco', () => {
    const s = sandboxConRana(100, 100)
    s.run('frog.ridingLog = { direction: createVector(1, 0), speed: 0.5 }')
    s.run('frog.update()')
    assert.equal(s.run('frog.position.x'), 100.5)
    assert.equal(s.run('frog.position.y'), 100)
  })

  test('update() con rana muerta solo cuenta deathFrames', () => {
    const s = sandboxConRana(100, 100)
    s.run(`frog.die('ROAD')`)
    assert.equal(s.run('frog.alive'), false)
    assert.equal(s.run('frog.deathCause'), 'ROAD')
    s.run('frog.update()')
    s.run('frog.update()')
    assert.equal(s.run('frog.deathFrames'), 2)
    assert.equal(s.run('frog.position.x'), 100)
  })

  test('die() limpia el salto en curso', () => {
    const s = sandboxConRana(100, 100)
    s.run(`frog.move(${DIR.up})`)
    assert.equal(s.run('frog.isJumping()'), true)
    s.run(`frog.die('WATER')`)
    assert.equal(s.run('frog.jumpFrames'), 0)
    assert.equal(s.run('frog.deathCause'), 'WATER')
  })

  test('deathFinished() exige los frames de animación más la espera', () => {
    const s = sandboxConRana(100, 100)
    s.run(`frog.die('ROAD')`)
    const total = s.run(
      'DEATH_SPRITES[FROG_DEATH.ROAD].length * DEATH_FRAME_TIME + DEATH_WAIT_FRAMES',
    )
    assert.equal(total, 3 * 10 + 60)
    assert.equal(s.run('frog.deathFinished()'), false)
    for (let i = 0; i < total - 1; i++) s.run('frog.update()')
    assert.equal(s.run('frog.deathFinished()'), false)
    s.run('frog.update()')
    assert.equal(s.run('frog.deathFinished()'), true)
  })

  test('deathFinished() con causa TIME (sin frames de animación)', () => {
    const s = sandboxConRana(100, 100)
    s.run(`frog.die('TIME')`)
    assert.equal(s.run('frog.deathFinished()'), false)
    for (let i = 0; i < s.run('DEATH_WAIT_FRAMES'); i++) s.run('frog.update()')
    assert.equal(s.run('frog.deathFinished()'), true)
  })
})

describe('Frog.sprite', () => {
  test('sprite normal según facing', () => {
    const s = sandboxConRana(100, 100)
    assert.equal(s.run('frog.sprite()'), 'frog_up')
    s.run('frog.facing = "left"')
    assert.equal(s.run('frog.sprite()'), 'frog_left')
  })

  test('sprite de salto mientras salta', () => {
    const s = sandboxConRana(100, 100)
    s.run(`frog.move(${DIR.right})`)
    assert.equal(s.run('frog.sprite()'), 'frog_right_jump')
  })

  test('secuencia de muerte por carretera y calavera al final', () => {
    const s = sandboxConRana(100, 100)
    s.run(`frog.die('ROAD')`)
    assert.equal(s.run('frog.sprite()'), 'death_road_1')
    s.run('frog.deathFrames = DEATH_FRAME_TIME')
    assert.equal(s.run('frog.sprite()'), 'death_road_2')
    s.run('frog.deathFrames = 2 * DEATH_FRAME_TIME')
    assert.equal(s.run('frog.sprite()'), 'death_road_3')
    s.run('frog.deathFrames = 3 * DEATH_FRAME_TIME')
    assert.equal(s.run('frog.sprite()'), 'death_skull')
  })

  test('muerte por agua usa los sprites de agua', () => {
    const s = sandboxConRana(100, 100)
    s.run(`frog.die('WATER')`)
    assert.equal(s.run('frog.sprite()'), 'death_water_1')
  })

  test('muerte por tiempo va directo a la calavera', () => {
    const s = sandboxConRana(100, 100)
    s.run(`frog.die('TIME')`)
    assert.equal(s.run('frog.sprite()'), 'death_skull')
  })
})

describe('rectsOverlap', () => {
  test('detecta solape y no solape', () => {
    const s = sandboxConRana()
    assert.equal(
      s.run('rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 })'),
      true,
    )
    assert.equal(
      s.run('rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 10, h: 10 })'),
      false,
    )
    assert.equal(
      s.run('rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 20, w: 5, h: 5 })'),
      false,
    )
  })
})

describe('facingOf', () => {
  test('prioriza el eje vertical', () => {
    const s = sandboxConRana()
    assert.equal(s.run('facingOf({ x: 1, y: -1 })'), 'up')
    assert.equal(s.run('facingOf({ x: -1, y: 1 })'), 'down')
    assert.equal(s.run('facingOf({ x: -1, y: 0 })'), 'left')
    assert.equal(s.run('facingOf({ x: 1, y: 0 })'), 'right')
  })
})
