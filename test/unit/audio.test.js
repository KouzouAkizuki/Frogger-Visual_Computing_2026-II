// Módulo de audio.
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { createSandbox } from '../helpers/harness.js'

describe('Mapas MUSIC/SFX', () => {
  test('@fast MUSIC y SFX declaran exactamente las pistas del repo', () => {
    const s = createSandbox()
    assert.deepEqual([...s.run('Object.keys(MUSIC)')], ['HomeScreen', 'MainSoundtrack', 'GameOver'])
    assert.deepEqual(
      [...s.run('Object.keys(SFX)')],
      ['Hop', 'DieOnLand', 'Drown', 'Homed', 'TimeWarning'],
    )
    for (const [clave, nombre] of Object.entries(s.run('MUSIC'))) {
      assert.equal(clave, nombre, `MUSIC.${clave} debe mapear a su propio nombre`)
    }
    for (const [clave, nombre] of Object.entries(s.run('SFX'))) {
      assert.equal(clave, nombre, `SFX.${clave} debe mapear a su propio nombre`)
    }
  })

  test('loadSounds() carga todas las pistas de MUSIC y SFX', () => {
    const s = createSandbox()
    const faltan = [
      ...s.run(`
      Object.keys(MUSIC)
        .concat(Object.keys(SFX))
        .filter((n) => !SOUNDS[n])
    `),
    ]
    assert.deepEqual(faltan, [], 'todas las pistas deben estar cargadas')
  })
})

describe('playMusic', () => {
  test('@fast reproduce una pista distinta a la actual', () => {
    const s = createSandbox()
    s.run(`playMusic('HomeScreen')`)
    assert.equal(s.run(`SOUNDS['HomeScreen'].reproducciones`), 1)
    s.run(`playMusic('MainSoundtrack')`)
    assert.equal(s.run(`SOUNDS['MainSoundtrack'].reproducciones`), 1)
    assert.equal(s.run(`SOUNDS['HomeScreen'].paused`), true)
  })

  test('@fast la misma pista sonando no se reinicia', () => {
    const s = createSandbox()
    s.run(`playMusic('HomeScreen')`)
    const reproducciones = s.run(`SOUNDS['HomeScreen'].reproducciones`)
    s.run(`playMusic('HomeScreen')`)
    assert.equal(s.run(`SOUNDS['HomeScreen'].reproducciones`), reproducciones)
  })

  test('playMusic deja la pista en loop según el argumento', () => {
    const s = createSandbox()
    s.run(`playMusic('HomeScreen')`)
    assert.equal(s.run(`SOUNDS['HomeScreen'].loop`), true)
    s.run(`playMusic('GameOver', false)`)
    assert.equal(s.run(`SOUNDS['GameOver'].loop`), false)
  })
})

describe('resetAudioForTest (R-7)', () => {
  test('@fast limpia currentMusic para empezar de cero', () => {
    const s = createSandbox()
    s.run(`playMusic('HomeScreen')`)
    assert.notEqual(s.run('currentMusic'), null)
    s.run('resetAudioForTest()')
    assert.equal(s.run('currentMusic'), null)
    s.run(`playMusic('HomeScreen')`)
    assert.equal(s.run(`SOUNDS['HomeScreen'].reproducciones`), 2)
  })

  test('stopMusic() también deja currentMusic en null', () => {
    const s = createSandbox()
    s.run(`playMusic('MainSoundtrack')`)
    s.run('stopMusic()')
    assert.equal(s.run('currentMusic'), null)
    assert.equal(s.run(`SOUNDS['MainSoundtrack'].paused`), true)
  })
})
