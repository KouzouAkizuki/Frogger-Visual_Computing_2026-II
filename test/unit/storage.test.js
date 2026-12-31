// Pruebas de storage.js.
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'

import { createSandbox, localStorageMock, localStorageBloqueado } from '../helpers/harness.js'

const KEY = 'frogger_highscore'

describe('storage.js — HIGH_SCORE_KEY', () => {
  test('@fast la clave usada es frogger_highscore', () => {
    const s = createSandbox()
    assert.equal(s.run('HIGH_SCORE_KEY'), 'frogger_highscore')
  })
})

describe('storage.js — loadHighScore', () => {
  test('@fast sin récord guardado devuelve 0', () => {
    const s = createSandbox()
    assert.equal(s.run('loadHighScore()'), 0)
  })

  test('@fast devuelve el récord guardado', () => {
    const ls = localStorageMock({ [KEY]: '1234' })
    const s = createSandbox({ localStorage: ls })
    assert.equal(s.run('loadHighScore()'), 1234)
  })

  test('devuelve 0 si el valor guardado no es un número', () => {
    const ls = localStorageMock({ [KEY]: 'abc' })
    const s = createSandbox({ localStorage: ls })
    assert.equal(s.run('loadHighScore()'), 0)
  })

  test('@fast devuelve 0 si el valor guardado es 0 o negativo', () => {
    for (const valor of ['0', '-50']) {
      const s = createSandbox({ localStorage: localStorageMock({ [KEY]: valor }) })
      assert.equal(s.run('loadHighScore()'), 0, `valor = ${valor}`)
    }
  })

  test('devuelve 0 si getItem devuelve null explícitamente', () => {
    const ls = localStorageMock()
    ls.setItem(KEY, null)
    const s = createSandbox({ localStorage: ls })
    assert.equal(s.run('loadHighScore()'), 0)
  })

  test('@fast no lanza si localStorage está bloqueado (devuelve 0)', () => {
    const s = createSandbox({ localStorage: localStorageBloqueado() })
    assert.equal(s.run('loadHighScore()'), 0)
  })

  test('ignora el resto de claves del almacenamiento', () => {
    const ls = localStorageMock({ otra_clave: '999', [KEY]: '7' })
    const s = createSandbox({ localStorage: ls })
    assert.equal(s.run('loadHighScore()'), 7)
  })
})

describe('storage.js — saveHighScore', () => {
  test('@fast escribe el récord en la clave correcta', () => {
    const ls = localStorageMock()
    const s = createSandbox({ localStorage: ls })
    s.run('saveHighScore(4321)')
    assert.equal(ls.getItem(KEY), '4321')
  })

  test('sobrescribe un récord anterior', () => {
    const ls = localStorageMock({ [KEY]: '10' })
    const s = createSandbox({ localStorage: ls })
    s.run('saveHighScore(99)')
    assert.equal(s.run('loadHighScore()'), 99)
  })

  test('@fast no lanza si localStorage está bloqueado', () => {
    const s = createSandbox({ localStorage: localStorageBloqueado() })
    s.run('saveHighScore(500)')
    assert.equal(s.run('loadHighScore()'), 0)
  })
})

describe('storage.js — ciclo completo', () => {
  test('@fast guardar y releer conserva el valor (ida y vuelta)', () => {
    const ls = localStorageMock()
    const s = createSandbox({ localStorage: ls })
    for (const valor of [10, 999, 123456]) {
      s.run(`saveHighScore(${valor})`)
      assert.equal(s.run('loadHighScore()'), valor)
    }
  })

  test('loadSprites no depende del almacenamiento', () => {
    const s = createSandbox()
    assert.equal(typeof s.run('loadSprites'), 'function')
    assert.equal(typeof s.run('loadHighScore'), 'function')
    assert.equal(typeof s.run('saveHighScore'), 'function')
  })
})
