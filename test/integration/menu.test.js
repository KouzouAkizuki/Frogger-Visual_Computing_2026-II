// Integración de menu.js.
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'

import { createSandbox, capturarError } from '../helpers/harness.js'

function menuPrincipal() {
  const s = createSandbox()
  s.run('m = new Menu()')
  return s
}

describe('Menu — estructura', () => {
  test('@fast arranca en MAIN con el cursor en 0', () => {
    const s = menuPrincipal()
    assert.equal(s.run('m.page'), s.run('MENU_PAGES.MAIN'))
    assert.equal(s.run('m.cursor'), 0)
  })

  test('@fast MAIN tiene 3 opciones en orden', () => {
    const s = menuPrincipal()
    const etiquetas = s.run('MENU_PAGES.MAIN.items.map((i) => i.label)')
    assert.equal(JSON.stringify(etiquetas), JSON.stringify(['JUGAR', 'CREDITOS', 'DOCUMENTACION']))
  })

  test('CREDITS tiene una sola opción (VOLVER)', () => {
    const s = menuPrincipal()
    const etiquetas = s.run('MENU_PAGES.CREDITS.items.map((i) => i.label)')
    assert.equal(JSON.stringify(etiquetas), JSON.stringify(['VOLVER']))
  })

  test('CREDITS lista a los 4 autores del proyecto', () => {
    const s = menuPrincipal()
    assert.equal(s.run('CREDITS.length'), 4)
    assert.equal(s.run('CREDITS[0]'), 'OSCAR RIVEROS PEREZ')
  })
})

describe('Menu.handleInput — navegación', () => {
  test('@fast DOWN avanza el cursor', () => {
    const s = menuPrincipal()
    s.run(`m.handleInput(INPUT.DOWN)`)
    assert.equal(s.run('m.cursor'), 1)
    s.run(`m.handleInput(INPUT.DOWN)`)
    assert.equal(s.run('m.cursor'), 2)
  })

  test('@fast UP retrocede el cursor', () => {
    const s = menuPrincipal()
    s.run(`m.handleInput(INPUT.UP)`)
    assert.equal(s.run('m.cursor'), 2)
  })

  test('@fast el cursor hace wrap en los dos sentidos', () => {
    const s = menuPrincipal()
    s.run(`m.handleInput(INPUT.DOWN)`)
    s.run(`m.handleInput(INPUT.DOWN)`)
    s.run(`m.handleInput(INPUT.DOWN)`)
    assert.equal(s.run('m.cursor'), 0)
    s.run(`m.handleInput(INPUT.UP)`)
    assert.equal(s.run('m.cursor'), 2)
    s.run(`m.handleInput(INPUT.UP)`)
    assert.equal(s.run('m.cursor'), 1)
  })

  test('un input irrelevante no mueve el cursor', () => {
    const s = menuPrincipal()
    s.run(`m.handleInput(INPUT.LEFT)`)
    s.run(`m.handleInput(INPUT.RIGHT)`)
    s.run(`m.handleInput(INPUT.OTHER)`)
    assert.equal(s.run('m.cursor'), 0)
  })

  test('SELECT en JUGAR devuelve PLAY', () => {
    const s = menuPrincipal()
    assert.equal(s.run(`m.handleInput(INPUT.SELECT)`), 'PLAY')
  })

  test('SELECT en cualquier otra opción devuelve NONE', () => {
    const s = menuPrincipal()
    s.run(`m.handleInput(INPUT.DOWN)`)
    assert.equal(s.run(`m.handleInput(INPUT.SELECT)`), 'NONE')
    s.run('m = new Menu()')
    s.run(`m.handleInput(INPUT.DOWN)`)
    s.run(`m.handleInput(INPUT.DOWN)`)
    assert.equal(s.run(`m.handleInput(INPUT.SELECT)`), 'NONE')
  })

  test('open() resetea el cursor a 0', () => {
    const s = menuPrincipal()
    s.run(`m.handleInput(INPUT.DOWN)`)
    s.run(`m.handleInput(INPUT.DOWN)`)
    assert.equal(s.run('m.cursor'), 2)
    s.run('m.open(MENU_PAGES.MAIN)')
    assert.equal(s.run('m.cursor'), 0)
  })
})

describe('Menu — páginas', () => {
  test('@fast CREDITOS lleva a la página de créditos', () => {
    const s = menuPrincipal()
    s.run(`m.handleInput(INPUT.DOWN)`)
    s.run(`m.handleInput(INPUT.SELECT)`)
    assert.equal(s.run('m.page'), s.run('MENU_PAGES.CREDITS'))
    assert.equal(s.run('m.cursor'), 0)
  })

  test('@fast VOLVER regresa a MAIN', () => {
    const s = menuPrincipal()
    s.run(`m.handleInput(INPUT.DOWN)`)
    s.run(`m.handleInput(INPUT.SELECT)`)
    assert.equal(s.run('m.page'), s.run('MENU_PAGES.CREDITS'))
    s.run(`m.handleInput(INPUT.SELECT)`)
    assert.equal(s.run('m.page'), s.run('MENU_PAGES.MAIN'))
  })

  test('DOCUMENTACION abre la URL de documentación en una pestaña nueva', () => {
    const s = menuPrincipal()
    s.run(`m.handleInput(INPUT.DOWN)`)
    s.run(`m.handleInput(INPUT.DOWN)`)
    s.run(`m.handleInput(INPUT.SELECT)`)
    const abiertas = s.llamadas.filter((l) => Array.isArray(l) && l[0] === 'window.open')
    assert.equal(abiertas.length, 1)
    assert.equal(abiertas[0][2], '_blank')
    assert.equal(abiertas[0][3], 'noopener')
    assert.match(abiertas[0][1], /^https:\/\//)
  })
})

describe('Menu.draw — sin excepciones', () => {
  test('@fast dibuja MAIN y CREDITS sin lanzar', () => {
    const s = menuPrincipal()
    const errorMain = capturarError(() => s.run('m.draw()'))
    assert.equal(errorMain, null, errorMain ? errorMain.message : '')

    s.run('m.open(MENU_PAGES.CREDITS)')
    const errorCredits = capturarError(() => s.run('m.draw()'))
    assert.equal(errorCredits, null, errorCredits ? errorCredits.message : '')
  })

  test('dibujar emite las primitivas esperadas del menú', () => {
    const s = menuPrincipal()
    s.llamadas.length = 0
    s.run('m.draw()')
    const tipos = s.llamadas.map((l) => (Array.isArray(l) ? l[0] : l))
    assert.ok(tipos.includes('push'))
    assert.ok(tipos.includes('pop'))
    assert.ok(tipos.includes('background'))
    assert.ok(tipos.includes('rect'))
    assert.ok(tipos.includes('image'))
  })

  test('CREDITS pinta el título y los 4 autores', () => {
    const s = menuPrincipal()
    s.run('m.open(MENU_PAGES.CREDITS)')
    s.llamadas.length = 0
    s.run('m.draw()')
    assert.equal(s.llamadas.length >= 4, true)
  })
})

describe('Menu — acoplamiento con Game', () => {
  test('@fast navegar hasta JUGAR arranca la partida', () => {
    const s = createSandbox()
    s.run('g = new Game()')
    assert.equal(s.run('g.state'), 'MENU')
    s.run(`g.handleInput(INPUT.SELECT)`)
    assert.equal(s.run('g.state'), 'PLAYING')
    assert.ok(s.run('g.frog') !== null)
  })

  test('entrar a CREDITOS y volver no arranca la partida', () => {
    const s = createSandbox()
    s.run('g = new Game()')
    s.run(`g.handleInput(INPUT.DOWN)`)
    s.run(`g.handleInput(INPUT.SELECT)`)
    assert.equal(s.run('g.state'), 'MENU')
    s.run(`g.handleInput(INPUT.SELECT)`)
    assert.equal(s.run('g.state'), 'MENU')
    assert.equal(s.run('g.frog'), null)
  })

  test('tras morir y volver al menú el cursor está reseteado', () => {
    const s = createSandbox()
    s.run('g = new Game()')
    s.run('g.startGame()')
    s.run('g.lives = 1')
    s.run('g.loseLife()')
    assert.equal(s.run('g.state'), 'GAME_OVER')
    s.run(`g.handleInput(INPUT.SELECT)`)
    assert.equal(s.run('g.state'), 'MENU')
    assert.equal(s.run('g.menu.page'), s.run('MENU_PAGES.MAIN'))
    assert.equal(s.run('g.menu.cursor'), 0)
  })
})
