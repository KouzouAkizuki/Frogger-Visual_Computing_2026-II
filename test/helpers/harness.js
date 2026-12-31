// Harness de pruebas.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import vm from 'node:vm'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

const ORDEN = [
  'constants.js',
  'sprites.js',
  'audio.js',
  'storage.js',
  'entities.js',
  'frog.js',
  'lanes.js',
  'menu.js',
  'game.js',
]

function crearVector(x = 0, y = 0) {
  return {
    x,
    y,
    add(v) {
      this.x += v.x
      this.y += v.y
      return this
    },
    mult(s) {
      this.x *= s
      this.y *= s
      return this
    },
    copy() {
      return crearVector(this.x, this.y)
    },
  }
}

export function localStorageMock(inicial = {}) {
  const datos = new Map(Object.entries(inicial))
  return {
    getItem: (clave) => (datos.has(clave) ? datos.get(clave) : null),
    setItem: (clave, valor) => datos.set(clave, String(valor)),
    removeItem: (clave) => datos.delete(clave),
    clear: () => datos.clear(),
    datos,
  }
}

export function localStorageBloqueado() {
  const lanzar = () => {
    throw new Error('localStorage bloqueado (modo privado)')
  }
  return { getItem: lanzar, setItem: lanzar, removeItem: lanzar, clear: lanzar }
}

export function createSandbox(opciones = {}) {
  const llamadas = []

  const math = Object.create(Math)
  math.random = opciones.random ?? (() => 0)

  const sandbox = {
    console,
    Math: math,
    run: (codigo) => vm.runInContext(codigo, sandbox, { filename: 'test-sandbox' }),
    p5: { Vector: { mult: (v, s) => crearVector(v.x * s, v.y * s) } },
    createVector: crearVector,
    image: (...args) => llamadas.push(['image', ...args]),
    rect: (...args) => llamadas.push(['rect', ...args]),
    noStroke: () => {},
    fill: () => {},
    push: () => llamadas.push('push'),
    pop: () => llamadas.push('pop'),
    background: () => llamadas.push('background'),
    translate: (...args) => llamadas.push(['translate', ...args]),
    floor: Math.floor,
    nf: (n) => String(n).padStart(5, '0'),
    loadImage: () => ({ width: 16, height: 16 }),
    Audio: class Audio {
      constructor(src) {
        this.src = src
        this.paused = true
        this.loop = false
        this.currentTime = 0
        this.preload = 'none'
        this.reproducciones = 0
      }
      play() {
        this.paused = false
        this.reproducciones++
        return Promise.resolve()
      }
      pause() {
        this.paused = true
      }
    },
    window: { open: (...args) => llamadas.push(['window.open', ...args]) },
    localStorage: opciones.localStorage ?? localStorageMock(),
    llamadas,
  }

  vm.createContext(sandbox)

  for (const archivo of ORDEN) {
    const codigo = readFileSync(path.join(RAIZ, 'frogger', archivo), 'utf8')
    vm.runInContext(codigo, sandbox, { filename: archivo })
  }

  sandbox.run('loadSprites()')
  sandbox.run('loadSounds()')

  return sandbox
}

export function capturarError(fn) {
  try {
    fn()
    return null
  } catch (error) {
    return error
  }
}
