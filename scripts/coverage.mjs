// Coverage real por archivo del juego.

import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, rmSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const JUEGO = path.join(RAIZ, 'frogger')

const OBJETIVO = {
  'constants.js': 100,
  'storage.js': 100,
  'entities.js': 90,
  'frog.js': 90,
  'lanes.js': 85,
  'game.js': 75,
  'menu.js': 60,
  'sprites.js': 60,
  'audio.js': 60,
}

// --- 1. Ejecutar la suite con profiler V8 -------------------------------------
// node --test recibe los archivos explícitos: los shells de Windows (cmd) no
// expanden glob por su cuenta y node solo los expande en argv directo, no al
// invocar binarios hijos.
function archivosTest(dir, base = dir) {
  const salida = []
  for (const entrada of readdirSync(dir, { withFileTypes: true })) {
    const ruta = path.join(dir, entrada.name)
    if (entrada.isDirectory()) salida.push(...archivosTest(ruta, base))
    else if (entrada.name.endsWith('.test.js')) salida.push(path.relative(base, ruta))
  }
  return salida
}

const dir = mkdtempSync(path.join(tmpdir(), 'frogger-cov-'))
const TESTDIR = path.join(RAIZ, 'test')
const archivos = archivosTest(TESTDIR).map((rel) => path.join(TESTDIR, rel))
execFileSync(process.execPath, ['--test', '--test-reporter=dot', ...archivos], {
  cwd: RAIZ,
  env: { ...process.env, NODE_V8_COVERAGE: dir },
  stdio: 'inherit',
})

// --- 2. Unir los perfiles ------------------------------------------------------
const ranges = new Map()
for (const archivo of readdirSync(dir)) {
  const perfil = JSON.parse(readFileSync(path.join(dir, archivo), 'utf8'))
  for (const result of perfil.result) {
    const nombre = result.url.split('/').pop().split('\\').pop()
    if (!Object.hasOwn(OBJETIVO, nombre)) continue
    const lista = ranges.get(nombre) ?? []
    for (const fn of result.functions ?? []) {
      for (const r of fn.ranges ?? []) {
        lista.push({ start: r.startOffset, end: r.endOffset, count: r.count })
      }
    }
    ranges.set(nombre, lista)
  }
}
rmSync(dir, { recursive: true, force: true })

// --- 3. Contar líneas ejecutables ---------------------------------------------
function lineasEjecutables(codigo) {
  const lineas = codigo.split('\n')
  const ejecutables = []
  let enBloque = false
  for (let i = 0; i < lineas.length; i++) {
    let texto = lineas[i].trim()
    if (enBloque) {
      const cierre = texto.indexOf('*/')
      if (cierre === -1) continue
      texto = texto.slice(cierre + 2).trim()
      enBloque = false
    }
    if (texto.startsWith('/*')) {
      if (!texto.includes('*/')) {
        enBloque = true
        continue
      }
      texto = texto.slice(texto.indexOf('*/') + 2).trim()
    }
    if (texto === '' || texto.startsWith('//')) continue
    ejecutables.push(i + 1)
  }
  return { lineas, ejecutables }
}

function offsetDeLinea(lineas, numero) {
  let offset = 0
  for (let i = 0; i < numero - 1; i++) offset += lineas[i].length + 1
  return offset
}

// --- 4. Informar ---------------------------------------------------------------
const filas = []
let totalEjecutables = 0
let totalCubiertas = 0

for (const [nombre, objetivo] of Object.entries(OBJETIVO)) {
  const codigo = readFileSync(path.join(JUEGO, nombre), 'utf8')
  const { lineas, ejecutables } = lineasEjecutables(codigo)
  const rangos = ranges.get(nombre) ?? []

  const cubiertas = []
  const sinCubrir = []
  for (const numero of ejecutables) {
    const inicio = offsetDeLinea(lineas, numero)
    const fin = inicio + lineas[numero - 1].length
    const tocada = rangos.some((r) => r.count > 0 && r.start < fin && r.end > inicio)
    ;(tocada ? cubiertas : sinCubrir).push(numero)
  }

  const pct = ejecutables.length === 0 ? 100 : (cubiertas.length / ejecutables.length) * 100
  totalEjecutables += ejecutables.length
  totalCubiertas += cubiertas.length
  filas.push({
    nombre,
    pct,
    cubiertas: cubiertas.length,
    total: ejecutables.length,
    objetivo,
    sinCubrir,
  })
}

filas.sort((a, b) => a.pct - b.pct)

const ancho = 16
console.log('')
console.log('Cobertura de líneas por archivo (frogger/*.js)')
console.log('-'.repeat(72))
console.log(
  'archivo'.padEnd(ancho) +
    'cobertura'.padStart(10) +
    'líneas'.padStart(12) +
    'objetivo'.padStart(10) +
    '  estado',
)
console.log('-'.repeat(72))
for (const f of filas) {
  const ok = f.pct >= f.objetivo
  console.log(
    f.nombre.padEnd(ancho) +
      `${f.pct.toFixed(2)}%`.padStart(10) +
      `${f.cubiertas}/${f.total}`.padStart(12) +
      `${f.objetivo}%`.padStart(10) +
      `  ${ok ? 'OK' : 'BAJO'}`,
  )
  if (!ok && f.sinCubrir.length > 0) {
    const muestra = f.sinCubrir.slice(0, 12).join(', ')
    console.log(' '.repeat(ancho) + `sin cubrir: ${muestra}${f.sinCubrir.length > 12 ? '…' : ''}`)
  }
}
console.log('-'.repeat(72))
const total = (totalCubiertas / totalEjecutables) * 100
console.log(
  'TOTAL'.padEnd(ancho) +
    `${total.toFixed(2)}%`.padStart(10) +
    `${totalCubiertas}/${totalEjecutables}`.padStart(12) +
    ''.padStart(10),
)
console.log('')

const bajos = filas.filter((f) => f.pct < f.objetivo)
if (bajos.length > 0) {
  console.error(`Fracaso: ${bajos.length} archivo(s) por debajo del objetivo.`)
  process.exit(1)
}
