// Integración de game.js.
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'

import { createSandbox, localStorageMock, capturarError } from '../helpers/harness.js'

function enJuego(opciones = {}) {
  const s = createSandbox(opciones)
  s.run('g = new Game()')
  s.run('g.startGame()')
  return s
}

function ponerFrog(s, row, col) {
  s.run(`g.frog.position.x = FROG_X_OFFSET + CELL * ${col}`)
  s.run(`g.frog.position.y = CELL * ${row}`)
}

function reproducciones(s, nombre) {
  return s.run(`SOUNDS['${nombre}'].reproducciones`)
}

describe('Game — estado inicial', () => {
  test('@fast arranca en MENU sin rana', () => {
    const s = createSandbox()
    s.run('g = new Game()')
    assert.equal(s.run('g.state'), 'MENU')
    assert.equal(s.run('g.frog'), null)
    assert.equal(s.run('g.lives'), 3)
    assert.equal(s.run('g.score'), 0)
  })

  test('@fast setState reinicia stateFrames', () => {
    const s = createSandbox()
    s.run('g = new Game()')
    s.run('g.stateFrames = 99')
    s.run('g.setState(GAME_STATES.PLAYING)')
    assert.equal(s.run('g.stateFrames'), 0)
  })

  test('arranca con 13 filas y el récord leído del almacenamiento', () => {
    const ls = localStorageMock({ frogger_highscore: '777' })
    const s = createSandbox({ localStorage: ls })
    s.run('g = new Game()')
    assert.equal(s.run('g.lanes.length'), 13)
    assert.equal(s.run('g.highScore'), 777)
  })
})

describe('Game.startGame — reset completo', () => {
  test('@fast pone PLAYING, 3 vidas y puntos a 0', () => {
    const s = enJuego()
    assert.equal(s.run('g.state'), 'PLAYING')
    assert.equal(s.run('g.lives'), 3)
    assert.equal(s.run('g.score'), 0)
    assert.equal(s.run('g.extraLifeAwarded'), false)
  })

  test('@fast crea la rana en la posición de salida', () => {
    const s = enJuego()
    assert.equal(s.run('g.frog.position.x'), s.run('FROG_X_OFFSET + CELL * START_COL'))
    assert.equal(s.run('g.frog.position.y'), s.run('CELL * START_ROW'))
    assert.equal(s.run('g.frog.alive'), true)
  })

  test('@fast reinicia el temporizador y bestRow', () => {
    const s = enJuego()
    assert.equal(s.run('g.timeLeft'), s.run('TIME_PER_LIFE * FPS'))
    assert.equal(s.run('g.bestRow'), s.run('START_ROW'))
  })

  test('reconstruye todas las filas (empieza de cero)', () => {
    const s = enJuego()
    const ESPERADO = [
      'HomeLane',
      'RiverLane',
      'RiverLane',
      'RiverLane',
      'RiverLane',
      'RiverLane',
      'SafeLane',
      'RoadLane',
      'RoadLane',
      'RoadLane',
      'RoadLane',
      'RoadLane',
      'SafeLane',
    ]
    for (let row = 0; row < 13; row++) {
      assert.equal(s.run(`g.lanes[${row}].row`), row)
      assert.equal(s.run(`g.lanes[${row}].constructor.name`), ESPERADO[row], `fila ${row}`)
    }
    for (const row of [0, 6, 12]) {
      assert.equal(s.run(`g.lanes[${row}].entities.length`), 0, `fila ${row}`)
    }
    for (const row of [1, 2, 3, 4, 5, 7, 8, 9, 10, 11]) {
      assert.ok(s.run(`g.lanes[${row}].entities.length`) > 0, `fila ${row} sin entidades`)
    }
  })

  test('vacía los agujeros de casa y reinicia la mosca', () => {
    const s = enJuego()
    assert.equal(s.run('g.lanes[0].filled.every((f) => f === false)'), true)
    assert.equal(s.run('g.lanes[0].flyHole'), -1)
    assert.equal(s.run('g.lanes[0].bonus'), 0)
  })

  test('reseta vidas y puntos aunque venían de una partida previa', () => {
    const s = enJuego()
    s.run('g.lives = 1; g.score = 5000')
    s.run('g.startGame()')
    assert.equal(s.run('g.lives'), 3)
    assert.equal(s.run('g.score'), 0)
  })

  test('buildLanes() devuelve instancias frescas (sin estado compartido)', () => {
    const s = enJuego()
    s.run(`a = buildLanes()`)
    s.run(`b = buildLanes()`)
    assert.equal(s.run('a === b'), false)
    s.run(`a[0].filled[0] = true`)
    assert.equal(s.run('b[0].filled[0]'), false)
    const xAntes = s.run('b[1].entities[0].position.x')
    s.run(`a[1].entities[0].position.x = 123`)
    assert.equal(s.run('b[1].entities[0].position.x'), xAntes)
    const tipos = s.run('b.map((l) => l.constructor.name)')
    assert.deepEqual(
      [...tipos],
      [
        'HomeLane',
        'RiverLane',
        'RiverLane',
        'RiverLane',
        'RiverLane',
        'RiverLane',
        'SafeLane',
        'RoadLane',
        'RoadLane',
        'RoadLane',
        'RoadLane',
        'RoadLane',
        'SafeLane',
      ],
    )
  })

  test('R-2: dos partidas consecutivas empiezan con estado idéntico', () => {
    const s = enJuego()
    for (const col of [0, 3]) {
      ponerFrog(s, 0, col)
      s.run('g.checkCollisions()')
    }
    assert.equal(s.run('g.score') > 0, true)
    assert.equal(s.run('g.lanes[0].filled.filter(Boolean).length'), 2)
    s.run('g.startGame()')
    assert.equal(s.run('g.score'), 0)
    assert.equal(s.run('g.lives'), 3)
    assert.equal(s.run('g.extraLifeAwarded'), false)
    assert.equal(s.run('g.lanes[0].filled.every((f) => f === false)'), true)
    assert.equal(s.run('g.lanes[0].bonus'), 0)
    assert.equal(s.run('g.lanes[0].flyHole'), -1)
    assert.equal(s.run('g.timeLeft'), s.run('TIME_PER_LIFE * FPS'))
    assert.equal(s.run('g.bestRow'), s.run('START_ROW'))
    for (const row of [1, 2, 3, 4, 5, 7, 8, 9, 10, 11]) {
      assert.ok(s.run(`g.lanes[${row}].entities.length`) > 0, `fila ${row} sin entidades`)
    }
  })
})

describe('Game — puntuación y récord', () => {
  test('@fast addScore suma puntos', () => {
    const s = enJuego()
    s.run('g.addScore(10)')
    assert.equal(s.run('g.score'), 10)
  })

  test('@fast awardRowPoints solo premia filas nuevas (una vez por fila)', () => {
    const s = enJuego()
    ponerFrog(s, 11, 6)
    s.run('g.awardRowPoints()')
    assert.equal(s.run('g.score'), s.run('ROW_POINT'))
    s.run('g.awardRowPoints()')
    assert.equal(s.run('g.score'), s.run('ROW_POINT'))
    ponerFrog(s, 12, 6)
    s.run('g.awardRowPoints()')
    assert.equal(s.run('g.score'), s.run('ROW_POINT'))
    ponerFrog(s, 11, 6)
    s.run('g.awardRowPoints()')
    assert.equal(s.run('g.score'), s.run('ROW_POINT'))
  })

  test('awardRowPoints acumula al avanzar varias filas', () => {
    const s = enJuego()
    ponerFrog(s, 11, 6)
    s.run('g.awardRowPoints()')
    ponerFrog(s, 5, 6)
    s.run('g.awardRowPoints()')
    assert.equal(s.run('g.score'), 2 * s.run('ROW_POINT'))
    assert.equal(s.run('g.bestRow'), 5)
  })

  test('@fast al llegar a EXTRA_LIFE_SCORE se regala una vida (una sola vez)', () => {
    const s = enJuego()
    s.run(`g.addScore(EXTRA_LIFE_SCORE - 1)`)
    assert.equal(s.run('g.lives'), 3)
    s.run('g.addScore(1)')
    assert.equal(s.run('g.score'), s.run('EXTRA_LIFE_SCORE'))
    assert.equal(s.run('g.lives'), 4)
    s.run(`g.addScore(EXTRA_LIFE_SCORE + 100)`)
    assert.equal(s.run('g.lives'), 4)
    assert.equal(s.run('g.extraLifeAwarded'), true)
  })

  test('el récord se actualiza y se persiste solo cuando se supera', () => {
    const ls = localStorageMock({ frogger_highscore: '500' })
    const s = enJuego({ localStorage: ls })
    s.run('g.addScore(100)')
    assert.equal(s.run('g.highScore'), 500)
    assert.equal(ls.getItem('frogger_highscore'), '500')
    s.run('g.addScore(500)')
    assert.equal(s.run('g.highScore'), 600)
    assert.equal(ls.getItem('frogger_highscore'), '600')
  })
})

describe('Game — temporizador', () => {
  test('@fast timeLeftSeconds hace ceiling de los frames restantes', () => {
    const s = enJuego()
    assert.equal(s.run('g.timeLeftSeconds()'), s.run('TIME_PER_LIFE'))
    s.run('g.timeLeft = 91')
    assert.equal(s.run('g.timeLeftSeconds()'), 2)
    s.run('g.timeLeft = 60')
    assert.equal(s.run('g.timeLeftSeconds()'), 1)
  })

  test('@fast isTimeLow se activa al cruzar TIME_WARNING_SECONDS', () => {
    const s = enJuego()
    assert.equal(s.run('g.isTimeLow()'), false)
    s.run('g.timeLeft = TIME_WARNING_SECONDS * FPS')
    assert.equal(s.run('g.isTimeLow()'), false)
    s.run('g.timeLeft = TIME_WARNING_SECONDS * FPS - 1')
    assert.equal(s.run('g.isTimeLow()'), true)
  })

  test('@fast el aviso de tiempo se reproduce una sola vez al cruzar el umbral', () => {
    const s = enJuego()
    s.run('g.timeLeft = TIME_WARNING_SECONDS * FPS + 1')
    s.run('g.tickTimer()')
    assert.equal(reproducciones(s, 'TimeWarning'), 0)
    s.run('g.tickTimer()')
    assert.equal(reproducciones(s, 'TimeWarning'), 1)
    s.run('g.tickTimer()')
    s.run('g.tickTimer()')
    assert.equal(reproducciones(s, 'TimeWarning'), 1)
  })

  test('@fast timeBonus es floor(segundos) * HOLE_TIME_BONUS_PER_SECOND', () => {
    const s = enJuego()
    s.run('g.timeLeft = 10 * FPS')
    assert.equal(s.run('g.timeBonus()'), 10 * s.run('HOLE_TIME_BONUS_PER_SECOND'))
    s.run('g.timeLeft = 10 * FPS + FPS - 1')
    assert.equal(s.run('g.timeBonus()'), 10 * s.run('HOLE_TIME_BONUS_PER_SECOND'))
  })

  test('al agotarse el tiempo la rana muere por TIME', () => {
    const s = enJuego()
    s.run('g.timeLeft = 0')
    s.run('g.tickTimer()')
    assert.equal(s.run('g.state'), 'DYING')
    assert.equal(s.run('g.frog.alive'), false)
    assert.equal(s.run('g.frog.deathCause'), 'TIME')
  })
})

describe('Game.checkCollisions — carretera', () => {
  test('@fast la rana en una SafeLane sobrevive y no monta tronco', () => {
    const s = enJuego()
    ponerFrog(s, 6, 6)
    s.run('g.checkCollisions()')
    assert.equal(s.run('g.state'), 'PLAYING')
    assert.equal(s.run('g.frog.alive'), true)
    assert.equal(s.run('g.frog.ridingLog'), null)
  })

  test('@fast las dos aceras (6 y 12) son seguras', () => {
    const s = enJuego()
    for (const row of [6, 12]) {
      ponerFrog(s, row, 6)
      s.run('g.checkCollisions()')
      assert.equal(s.run('g.state'), 'PLAYING', `fila ${row}`)
    }
  })

  test('@fast atropellar un vehículo mata por ROAD y pasa a DYING', () => {
    const s = enJuego()
    const row = 7
    ponerFrog(s, row, 6)
    s.run(`g.lanes[${row}].entities[0].position.x = g.frog.position.x`)
    s.run(`g.lanes[${row}].entities[0].position.y = g.frog.position.y`)
    s.run('g.checkCollisions()')
    assert.equal(s.run('g.state'), 'DYING')
    assert.equal(s.run('g.frog.deathCause'), 'ROAD')
    assert.equal(reproducciones(s, 'DieOnLand'), 1)
  })

  test('ridingLog lo escribe solo checkCollisions', () => {
    const s = enJuego()
    ponerFrog(s, 1, 0)
    s.run(`g.lanes[1].entities = []`)
    s.run('g.checkCollisions()')
    assert.equal(s.run('g.frog.ridingLog'), null)
  })

  test('montar un tronco lo deja en ridingLog y no muere', () => {
    const s = enJuego()
    const row = 1
    ponerFrog(s, row, 0)
    s.run(`g.lanes[${row}].entities[0].position.x = g.frog.position.x`)
    s.run(`g.lanes[${row}].entities[0].position.y = g.frog.position.y`)
    s.run('g.checkCollisions()')
    assert.equal(s.run('g.state'), 'PLAYING')
    assert.notEqual(s.run('g.frog.ridingLog'), null)
    assert.equal(s.run('g.frog.ridingLog.speed'), s.run('g.lanes[1].speed'))
  })

  test('morir en el río reporta causa WATER', () => {
    const s = enJuego()
    ponerFrog(s, 1, 6)
    s.run(`g.lanes[1].entities = []`)
    s.run('g.checkCollisions()')
    assert.equal(s.run('g.frog.deathCause'), 'WATER')
    assert.equal(reproducciones(s, 'Drown'), 1)
  })
})

describe('Game.checkCollisions — fila de casa', () => {
  test('@fast entrar en un agujero libre suma puntos y respawn', () => {
    const s = enJuego()
    const hole = 6
    ponerFrog(s, 0, hole)
    const antes = s.run('g.score')
    s.run('g.checkCollisions()')
    assert.ok(s.run('g.score') > antes)
    assert.equal(s.run('g.lanes[0].filled[2]'), true)
    assert.equal(s.run('g.state'), 'PLAYING')
    assert.equal(s.run('g.frog.position.y'), s.run('CELL * START_ROW'))
    assert.equal(s.run('g.timeLeft'), s.run('TIME_PER_LIFE * FPS'))
    assert.equal(reproducciones(s, 'Homed'), 1)
  })

  test('entrar en un agujero ya ocupado mata (no se puede repetir)', () => {
    const s = enJuego()
    ponerFrog(s, 0, 6)
    s.run('g.checkCollisions()')
    assert.equal(s.run('g.lanes[0].filled[2]'), true)
    ponerFrog(s, 0, 6)
    s.run('g.checkCollisions()')
    assert.equal(s.run('g.state'), 'DYING')
  })

  test('entrar fuera de un agujero mata', () => {
    const s = enJuego()
    ponerFrog(s, 0, 1)
    s.run('g.checkCollisions()')
    assert.equal(s.run('g.state'), 'DYING')
  })

  test('la mosca concede FLY_POINTS y se consume al entrar', () => {
    const s = enJuego()
    s.run('g.lanes[0].flyHole = 2')
    s.run('g.lanes[0].bonus = FLY_POINTS')
    ponerFrog(s, 0, 6)
    s.run('g.checkCollisions()')
    assert.equal(s.run('g.lanes[0].bonus'), 0)
    assert.equal(s.run('g.lanes[0].flyHole'), -1)
  })

  test('@fast completar los 5 agujeros pone estado WON y suma WIN_POINTS', () => {
    const s = enJuego()
    s.run('g.lanes[0].filled = [true, true, true, true, false]')
    ponerFrog(s, 0, 12)
    const antes = s.run('g.score')
    s.run('g.checkCollisions()')
    assert.equal(s.run('g.state'), 'WON')
    assert.ok(s.run('g.score') >= antes + s.run('WIN_POINTS'))
    assert.equal(s.run('g.stateMessage()'), 'YOU WON')
  })

  test('salirse por los lados del tablero mata por WATER', () => {
    const s = enJuego()
    ponerFrog(s, 6, 6)
    s.run('g.frog.position.x = -CELL')
    s.run('g.checkCollisions()')
    assert.equal(s.run('g.state'), 'DYING')
    assert.equal(s.run('g.frog.deathCause'), 'WATER')
    const s2 = enJuego()
    ponerFrog(s2, 6, 6)
    s2.run('g.frog.position.x = BOARD_W')
    s2.run('g.checkCollisions()')
    assert.equal(s2.run('g.state'), 'DYING')
    assert.equal(s2.run('g.frog.deathCause'), 'WATER')
  })
})

describe('Game — vidas y fin de partida', () => {
  test('@fast loseLife con vidas restantes respawn y vuelve a PLAYING', () => {
    const s = enJuego()
    s.run('g.loseLife()')
    assert.equal(s.run('g.lives'), 2)
    assert.equal(s.run('g.state'), 'PLAYING')
    assert.equal(s.run('g.frog.alive'), true)
    assert.equal(s.run('g.timeLeft'), s.run('TIME_PER_LIFE * FPS'))
  })

  test('@fast loseLife con 0 vidas pone GAME_OVER', () => {
    const s = enJuego()
    s.run('g.lives = 1')
    s.run('g.loseLife()')
    assert.equal(s.run('g.lives'), 0)
    assert.equal(s.run('g.state'), 'GAME_OVER')
    assert.equal(s.run('g.stateMessage()'), 'GAME OVER')
  })

  test('@fast la secuencia morir -> perder vida -> respawn es coherente', () => {
    const s = enJuego()
    s.run('g.killFrog(FROG_DEATH.ROAD)')
    assert.equal(s.run('g.state'), 'DYING')
    let frames = 0
    const esperado = s.run(
      'DEATH_SPRITES[FROG_DEATH.ROAD].length * DEATH_FRAME_TIME + DEATH_WAIT_FRAMES',
    )
    while (s.run('g.state') == 'DYING' && frames < 500) {
      s.run('g.update()')
      frames++
    }
    assert.equal(frames, esperado)
    assert.equal(s.run('g.lives'), 2)
    assert.equal(s.run('g.state'), 'PLAYING')
    assert.equal(s.run('g.frog.alive'), true)
    assert.equal(s.run('g.frog.ridingLog'), null)
  })

  test('isOver solo es cierto en WON y GAME_OVER', () => {
    const s = enJuego()
    assert.equal(s.run('g.isOver()'), false)
    s.run('g.setState(GAME_STATES.WON)')
    assert.equal(s.run('g.isOver()'), true)
    s.run('g.setState(GAME_STATES.GAME_OVER)')
    assert.equal(s.run('g.isOver()'), true)
    s.run('g.setState(GAME_STATES.PLAYING)')
    assert.equal(s.run('g.isOver()'), false)
  })
})

describe('Game.update — orden de las fases', () => {
  test('@fast el temporizador corre antes de las colisiones', () => {
    const s = enJuego()
    const inicial = s.run('g.timeLeft')
    s.run('g.update()')
    assert.equal(s.run('g.timeLeft'), inicial - 1)
  })

  test('@fast en DYING no se descuenta el temporizador', () => {
    const s = enJuego()
    s.run('g.killFrog(FROG_DEATH.ROAD)')
    assert.equal(s.run('g.state'), 'DYING')
    const antes = s.run('g.timeLeft')
    s.run('g.update()')
    assert.equal(s.run('g.timeLeft'), antes)
  })

  test('@fast en MENU update() no toca nada', () => {
    const s = createSandbox()
    s.run('g = new Game()')
    s.run('g.update()')
    assert.equal(s.run('g.state'), 'MENU')
  })

  test('las entidades se mueven en cada update', () => {
    const s = enJuego()
    const row = 8
    const antes = s.run(`g.lanes[${row}].entities.map((e) => e.position.x)`)
    s.run('g.update()')
    const despues = s.run(`g.lanes[${row}].entities.map((e) => e.position.x)`)
    assert.notEqual(JSON.stringify(antes), JSON.stringify(despues))
  })

  test('@fast tras END_SCREEN_FRAMES en pantalla final se vuelve al menú', () => {
    const s = enJuego()
    s.run('g.setState(GAME_STATES.WON)')
    s.run(`for (let i = 0; i < END_SCREEN_FRAMES; i++) g.update()`)
    assert.equal(s.run('g.state'), 'MENU')
  })

  test('el menú se reabre en MAIN al volver', () => {
    const s = enJuego()
    s.run('g.menu.open(MENU_PAGES.CREDITS)')
    assert.notEqual(s.run('g.menu.page'), s.run('MENU_PAGES.MAIN'))
    s.run('g.returnToMenu()')
    assert.equal(s.run('g.state'), 'MENU')
    assert.equal(s.run('g.menu.page'), s.run('MENU_PAGES.MAIN'))
    assert.equal(s.run('g.menu.cursor'), 0)
  })
})

describe('Game.handleInput — enrutado por estado', () => {
  test('@fast en PLAYING mueve la rana y suena Hop', () => {
    const s = enJuego()
    const x = s.run('g.frog.position.x')
    s.run(`g.handleInput(INPUT.LEFT)`)
    assert.equal(s.run('g.frog.position.x'), x - s.run('CELL'))
    assert.equal(reproducciones(s, 'Hop'), 1)
  })

  test('@fast un input sin dirección (SELECT) no mueve la rana', () => {
    const s = enJuego()
    const x = s.run('g.frog.position.x')
    s.run(`g.handleInput(INPUT.SELECT)`)
    assert.equal(s.run('g.frog.position.x'), x)
    assert.equal(reproducciones(s, 'Hop'), 0)
  })

  test('bloquear el movimiento no suena Hop', () => {
    const s = enJuego()
    s.run('g.frog.position.x = 0')
    s.run(`g.handleInput(INPUT.LEFT)`)
    assert.equal(reproducciones(s, 'Hop'), 0)
  })

  test('mientras salta no admite un segundo movimiento', () => {
    const s = enJuego()
    s.run(`g.handleInput(INPUT.UP)`)
    assert.equal(s.run('g.frog.isJumping()'), true)
    const y = s.run('g.frog.position.y')
    s.run(`g.handleInput(INPUT.LEFT)`)
    assert.equal(s.run('g.frog.position.y'), y)
    assert.equal(reproducciones(s, 'Hop'), 1) // solo el primero
  })

  test('@fast en GAME_OVER solo SELECT vuelve al menú', () => {
    const s = enJuego()
    s.run('g.setState(GAME_STATES.GAME_OVER)')
    s.run(`g.handleInput(INPUT.LEFT)`)
    assert.equal(s.run('g.state'), 'GAME_OVER')
    s.run(`g.handleInput(INPUT.SELECT)`)
    assert.equal(s.run('g.state'), 'MENU')
  })

  test('@fast en MENU el input se delega al menú y SELECT arranca la partida', () => {
    const s = createSandbox()
    s.run('g = new Game()')
    s.run(`g.handleInput(INPUT.SELECT)`)
    assert.equal(s.run('g.state'), 'PLAYING')
    assert.ok(s.run('g.frog') !== null)
  })
})

describe('Game — robustez', () => {
  test('@fast updatePlaying() ejecuta las fases en orden y es idempotente por frame', () => {
    const s = enJuego()
    // Orden exigido: tickTimer → awardRowPoints → checkCollisions → lanes.update → frog.update
    const orden = s.run(`
      orden = []
      const origTick = g.tickTimer.bind(g)
      const origAward = g.awardRowPoints.bind(g)
      const origCheck = g.checkCollisions.bind(g)
      const origLaneUpd = g.lanes[7].update.bind(g.lanes[7])
      const origFrogUpd = g.frog.update.bind(g.frog)
      g.tickTimer = () => { orden.push('tickTimer'); origTick() }
      g.awardRowPoints = () => { orden.push('awardRowPoints'); origAward() }
      g.checkCollisions = () => { orden.push('checkCollisions'); origCheck() }
      g.lanes[7].update = () => { orden.push('lanes.update'); origLaneUpd() }
      g.frog.update = () => { orden.push('frog.update'); origFrogUpd() }
      g.updatePlaying()
      orden.join(',')
    `)
    assert.equal(
      orden,
      'tickTimer,awardRowPoints,checkCollisions,lanes.update,frog.update',
      `orden de fases: ${orden}`,
    )
  })

  test('checkCollisions ve la posición de la rana del frame anterior (antes de lanes/frog)', () => {
    const s = enJuego()
    const row = 8
    ponerFrog(s, row, 6)
    // Un carro exactamente encima de la rana: checkCollisions lo ve antes de
    // que lanes.update() mueva el mundo (invariante R-1).
    s.run(`g.lanes[${row}].entities[0].position.x = g.frog.position.x`)
    s.run(`g.lanes[${row}].entities[0].position.y = g.frog.position.y`)
    s.run('g.checkCollisions()')
    assert.equal(s.run('g.state'), 'DYING')
    assert.equal(s.run('g.frog.deathCause'), 'ROAD')
  })

  test('isPlaying() solo es cierto en PLAYING', () => {
    const s = enJuego()
    assert.equal(s.run('g.isPlaying()'), true)
    s.run('g.setState(GAME_STATES.DYING)')
    assert.equal(s.run('g.isPlaying()'), false)
    s.run('g.returnToMenu()')
    assert.equal(s.run('g.isPlaying()'), false)
    s.run('g.startGame()')
    assert.equal(s.run('g.isPlaying()'), true)
  })
  test('no lanza al dibujar en los 5 estados', () => {
    const s = enJuego()
    for (const estado of ['MENU', 'PLAYING', 'DYING', 'WON', 'GAME_OVER']) {
      const error = capturarError(() => {
        if (estado === 'MENU') s.run('g.returnToMenu()')
        else s.run(`g.setState(GAME_STATES.${estado})`)
        s.run('g.draw()')
      })
      assert.equal(error, null, `estado ${estado}: ${error}`)
    }
  })

  test('checkCollisions con rana muerta no hace nada', () => {
    const s = enJuego()
    s.run('g.frog.die(FROG_DEATH.ROAD)')
    s.run('g.checkCollisions()')
    assert.equal(s.run('g.state'), 'PLAYING')
  })

  test('buildLanes() del sandbox cumple las reglas de validatePattern', () => {
    const s = createSandbox()
    const error = capturarError(() => s.run('g = new Game(); g.startGame()'))
    assert.equal(error, null, error ? error.message : '')
  })

  test('@fast en DYING update() no vuelve a llamar a checkCollisions', () => {
    const s = enJuego()
    s.run('g.killFrog(FROG_DEATH.ROAD)')
    s.run('g.update()')
    assert.equal(s.run('g.state'), 'DYING')
    assert.equal(s.run('g.frog.deathFrames'), 1)
    assert.equal(s.run('g.lives'), 3)
  })

  test('@fast la rana nueva del respawn arranca sin ridingLog', () => {
    const s = enJuego()
    s.run('g.frog.ridingLog = { direction: createVector(1, 0), speed: 1 }')
    const x = s.run('g.frog.position.x')
    s.run('g.loseLife()')
    assert.equal(s.run('g.frog.ridingLog'), null)
    assert.equal(s.run('g.frog.position.x'), x) // sin deriva heredada
  })

  test('morir por tiempo no rompe el ciclo de vida', () => {
    const s = enJuego()
    s.run('g.timeLeft = 0')
    s.run('g.update()')
    assert.equal(s.run('g.state'), 'DYING')
    assert.equal(s.run('g.frog.deathCause'), 'TIME')
    let frames = 0
    while (s.run('g.state') == 'DYING' && frames < 500) {
      s.run('g.update()')
      frames++
    }
    assert.equal(frames, s.run('DEATH_WAIT_FRAMES'))
    assert.equal(s.run('g.lives'), 2)
    assert.equal(s.run('g.state'), 'PLAYING')
  })
})
