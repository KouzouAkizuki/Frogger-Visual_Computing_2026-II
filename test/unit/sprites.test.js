import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { createSandbox } from '../helpers/harness.js'

function glifosCentrados(s, texto) {
  s.run(`llamadas.length = 0; drawTextCentered(${JSON.stringify(texto)}, 0, 0)`)
  return s.run(
    `llamadas.filter((c) => Array.isArray(c) && c[0] === 'image').map((c) => Math.round(c[2] / FONT_SIZE))`,
  )
}

describe('stripAccents', () => {
  test('@fast quita acentos y diéresis', () => {
    const s = createSandbox()
    assert.equal(s.run(`stripAccents('ÁÉÍÓÚ')`), 'AEIOU')
    assert.equal(s.run(`stripAccents('ñÑ')`), 'NN')
    assert.equal(s.run(`stripAccents('ÀÈÌÒÙ')`), 'AEIOU')
  })

  test('deja intactos los caracteres sin acento', () => {
    const s = createSandbox()
    assert.equal(s.run(`stripAccents('ABCDEFGHI')`), 'ABCDEFGHI')
    assert.equal(s.run(`stripAccents('0123456789-')`), '0123456789-')
  })
})

describe('drawTextCentered (R-5)', () => {
  test('@fast dibuja 4 glifos para AÑOS, no 5 huecos', () => {
    const s = createSandbox()
    const glifos = glifosCentrados(s, 'AÑOS')
    assert.equal(glifos.length, 4, `deben dibujarse 4 glifos, se dibujaron ${glifos.length}`)
    assert.deepEqual(glifos, [12, 13, 14, 15])
  })

  test('@fast el ancho usado para centrar es el de la cadena normalizada', () => {
    const s = createSandbox()
    const glifos = glifosCentrados(s, 'AÑOS')
    const centroEsperado = s.run(`(CANVAS_W - stripAccents('AÑOS').length * FONT_SIZE) / 2`)
    assert.equal(glifos[0] * s.run('FONT_SIZE'), centroEsperado)
  })

  test('dibuja los 4 glifos separados por FONT_SIZE', () => {
    const s = createSandbox()
    const glifos = glifosCentrados(s, 'AÑOS')
    for (let i = 1; i < glifos.length; i++) {
      assert.equal(glifos[i] - glifos[i - 1], 1, `glifo ${i} debe ir una columna después`)
    }
  })

  test('un texto sin acentos se comporta igual que antes', () => {
    const s = createSandbox()
    const glifos = glifosCentrados(s, 'YOU WON')
    assert.equal(glifos.length, 6, 'YOU WON tiene 6 caracteres (el espacio no se dibuja)')
    assert.deepEqual(glifos, [11, 12, 13, 15, 16, 17])
  })

  test('ignora caracteres fuera de FONT_CHARS', () => {
    const s = createSandbox()
    const glifos = glifosCentrados(s, 'OK?')
    assert.equal(glifos.length, 2, 'solo O y K existen en la fuente')
  })
})

describe('drawText', () => {
  test('@fast dibuja cada carácter dibujable en su columna', () => {
    const s = createSandbox()
    s.run(`llamadas.length = 0; drawText('AÑOS', 0, 0, 0)`)
    const glifos = s.run(
      `llamadas.filter((c) => Array.isArray(c) && c[0] === 'image').map((c) => Math.round(c[2] / FONT_SIZE))`,
    )
    assert.deepEqual(glifos, [0, 1, 2, 3])
  })

  test('respeta el deslocamiento x del parámetro', () => {
    const s = createSandbox()
    const x = s.run('2 * CELL')
    s.run(`llamadas.length = 0; drawText('OK', ${x}, 0, 0)`)
    const xs = s.run(
      `llamadas.filter((c) => Array.isArray(c) && c[0] === 'image').map((c) => c[2])`,
    )
    assert.deepEqual(xs, [x, x + s.run('FONT_SIZE')])
  })
})
