const GAME_STATES = {
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  DYING: 'DYING',
  WON: 'WON',
  GAME_OVER: 'GAME_OVER',
}

const INPUT = {
  UP: 'UP',
  DOWN: 'DOWN',
  LEFT: 'LEFT',
  RIGHT: 'RIGHT',
  SELECT: 'SELECT',
  OTHER: 'OTHER',
}

const DIRECTIONS = {
  [INPUT.UP]: { x: 0, y: -1 },
  [INPUT.DOWN]: { x: 0, y: 1 },
  [INPUT.LEFT]: { x: -1, y: 0 },
  [INPUT.RIGHT]: { x: 1, y: 0 },
}

const DEATH_SOUNDS = {
  [FROG_DEATH.ROAD]: 'DieOnLand',
  [FROG_DEATH.WATER]: 'Drown',
  [FROG_DEATH.TIME]: 'DieOnLand',
}

const PLATAFORMAS = {
  Log: () => (typeof Log !== 'undefined' ? Log : null),
  Turtle: () => (typeof Turtle !== 'undefined' ? Turtle : null),
  DivingTurtle: () => (typeof DivingTurtle !== 'undefined' ? DivingTurtle : null),
}

const LEVEL = [
  { tipo: 'home', holes: [0, 3, 6, 9, 12] },
  {
    tipo: 'river',
    dir: 1,
    speed: 0.35,
    loopCells: 18,
    pattern: [
      { x: 0, w: 4 },
      { x: 6, w: 4 },
      { x: 12, w: 4 },
    ],
  },
  {
    tipo: 'river',
    dir: -1,
    speed: 0.45,
    loopCells: 17,
    pattern: [
      { x: 0, w: 2 },
      { x: 4, w: 2, Platform: 'DivingTurtle' },
      { x: 9, w: 2 },
      { x: 13, w: 2 },
    ],
    platform: 'Turtle',
  },
  {
    tipo: 'river',
    dir: 1,
    speed: 0.6,
    loopCells: 20,
    pattern: [
      { x: 0, w: 6 },
      { x: 9, w: 6 },
    ],
  },
  {
    tipo: 'river',
    dir: 1,
    speed: 0.4,
    loopCells: 17,
    pattern: [
      { x: 0, w: 3 },
      { x: 5, w: 3 },
      { x: 10, w: 3 },
    ],
  },
  {
    tipo: 'river',
    dir: -1,
    speed: 0.35,
    loopCells: 17,
    pattern: [
      { x: 0, w: 3 },
      { x: 5, w: 3 },
      { x: 10, w: 3, Platform: 'DivingTurtle' },
    ],
    platform: 'Turtle',
  },
  { tipo: 'safe' },
  {
    tipo: 'road',
    dir: -1,
    speed: 0.45,
    loopCells: 16,
    pattern: [
      { x: 0, w: 2 },
      { x: 7, w: 2 },
    ],
    sprite: 'truck',
  },
  {
    tipo: 'road',
    dir: 1,
    speed: 0.9,
    loopCells: 16,
    pattern: [{ x: 3, w: 1 }],
    sprite: 'car_white',
  },
  {
    tipo: 'road',
    dir: -1,
    speed: 0.6,
    loopCells: 15,
    pattern: [
      { x: 0, w: 1 },
      { x: 5, w: 1 },
      { x: 9, w: 1 },
    ],
    sprite: 'car_pink',
  },
  {
    tipo: 'road',
    dir: 1,
    speed: 0.45,
    loopCells: 15,
    pattern: [
      { x: 0, w: 1 },
      { x: 4, w: 1 },
      { x: 8, w: 1 },
    ],
    sprite: 'bulldozer',
  },
  {
    tipo: 'road',
    dir: -1,
    speed: 0.5,
    loopCells: 15,
    pattern: [
      { x: 0, w: 1 },
      { x: 4, w: 1 },
      { x: 8, w: 1 },
    ],
    sprite: 'car_yellow',
  },
  { tipo: 'safe' },
]

function resolverPlataforma(nombre) {
  if (typeof nombre !== 'string') return nombre
  const resolver = PLATAFORMAS[nombre]
  if (resolver == null) throw new Error(`Plataforma desconocida: ${nombre}`)
  return resolver()
}

function buildLanes() {
  return LEVEL.map((spec, row) => {
    let lane
    if (spec.tipo === 'safe') lane = new SafeLane()
    else if (spec.tipo === 'home') lane = new HomeLane(spec.holes)
    else if (spec.tipo === 'river')
      lane = new RiverLane(
        spec.dir,
        spec.speed,
        spec.loopCells,
        spec.pattern.map((e) => ({
          ...e,
          Platform: e.Platform ? resolverPlataforma(e.Platform) : undefined,
        })),
        resolverPlataforma(spec.platform || 'Log'),
      )
    else lane = new RoadLane(spec.dir, spec.speed, spec.loopCells, spec.pattern, spec.sprite)
    lane.build(row)
    return lane
  })
}

class Game {
  constructor() {
    this.lives = START_LIVES
    this.score = 0
    this.highScore = loadHighScore()
    this.frog = null
    this.lanes = buildLanes()
    this.menu = new Menu()
    this.setState(GAME_STATES.MENU)
  }

  /**
   * Cambia el estado de la partida y reinicia el contador de frames del estado.
   * @param {string} next - Estado destino (GAME_STATES.*).
   * @returns {void}
   */
  setState(next) {
    this.state = next
    this.stateFrames = 0
    this.playStateMusic()
  }

  playStateMusic() {
    if (this.state == GAME_STATES.MENU) playMusic('HomeScreen')
    else if (this.state == GAME_STATES.PLAYING) playMusic('MainSoundtrack')
    else if (this.isOver()) playMusic('GameOver', false)
  }

  /**
   * Aplica una entrada del jugador a la partida según el estado actual.
   * @param {string} input - Uno de INPUT.UP/DOWN/LEFT/RIGHT/SELECT/OTHER.
   * @returns {void}
   */
  handleInput(input) {
    if (this.state == GAME_STATES.MENU) {
      if (this.menu.handleInput(input) == MENU_ACTION.PLAY) this.startGame()
    } else if (this.isOver()) {
      if (input == INPUT.SELECT) this.returnToMenu()
    } else if (this.state == GAME_STATES.PLAYING) {
      const direction = DIRECTIONS[input]
      if (direction != null && this.frog.move(direction)) playSound('Hop')
    }
  }

  /**
   * Avanza la partida un frame. Invariante: mientras el estado sea PLAYING,
   * updatePlaying() ejecuta tickTimer → awardRowPoints → checkCollisions →
   * lanes.update → frog.update, en ese orden.
   * @returns {void}
   */
  update() {
    this.stateFrames++
    if (this.isOver() && this.stateFrames >= END_SCREEN_FRAMES) {
      this.returnToMenu()
      return
    }
    if (this.state == GAME_STATES.DYING) {
      this.updateDying()
      return
    }
    if (this.isPlaying()) this.updatePlaying()
  }

  updatePlaying() {
    this.tickTimer()
    if (!this.isPlaying()) return
    this.awardRowPoints()
    this.checkCollisions()
    if (!this.isPlaying()) return
    for (const lane of this.lanes) lane.update()
    this.frog.update()
  }

  isPlaying() {
    return this.state == GAME_STATES.PLAYING
  }

  updateDying() {
    for (const lane of this.lanes) lane.update()

    this.frog.update()
    if (this.frog.deathFinished()) this.loseLife()
  }

  tickTimer() {
    const wasLow = this.isTimeLow()
    this.timeLeft -= 1
    if (!wasLow && this.isTimeLow()) playSound('TimeWarning')
    if (this.timeLeft <= 0) this.killFrog(FROG_DEATH.TIME)
  }

  isTimeLow() {
    return this.timeLeft < TIME_WARNING_SECONDS * FPS
  }

  timeLeftSeconds() {
    return Math.ceil(this.timeLeft / FPS)
  }

  timeBonus() {
    return Math.floor(this.timeLeft / FPS) * HOLE_TIME_BONUS_PER_SECOND
  }

  awardRowPoints() {
    const row = this.frog.row()
    if (row < this.bestRow) {
      this.bestRow = row
      this.addScore(ROW_POINT)
    }
  }

  /**
   * Suma puntos al marcador, persiste el récord si se supera y concede la vida
   * extra una única vez al alcanzar EXTRA_LIFE_SCORE.
   * @param {number} points - Puntos a sumar (puede ser 0).
   * @returns {void}
   */
  addScore(points) {
    this.score += points
    if (this.score > this.highScore) {
      this.highScore = this.score
      saveHighScore(this.highScore)
    }
    if (!this.extraLifeAwarded && this.score >= EXTRA_LIFE_SCORE) {
      this.lives++
      this.extraLifeAwarded = true
    }
  }

  draw() {
    if (this.state == GAME_STATES.MENU) {
      this.menu.draw()
      return
    }

    background(COLORS.WATER)

    push()
    translate(0, HUD_TOP)
    this.drawBoard()
    if (this.state != GAME_STATES.WON) this.frog.draw()
    pop()

    this.drawHUD()
  }

  drawBoard() {
    for (const lane of this.lanes) lane.draw()
  }

  drawHUD() {
    const bottomY = HUD_TOP + BOARD_H

    drawText('1-UP', 2 * CELL, 0, FONT_COLORS.WHITE)
    drawText('HI-SCORE', 5 * CELL, 0, FONT_COLORS.WHITE)
    drawText(nf(this.score, 5), 2 * CELL, FONT_SIZE, FONT_COLORS.RED)
    drawText(nf(this.highScore, 5), 6 * CELL, FONT_SIZE, FONT_COLORS.RED)

    push()
    noStroke()
    fill(COLORS.ROAD)
    rect(0, bottomY, BOARD_W, HUD_BOTTOM)
    for (let i = 0; i < this.lives; i++) drawSprite('life', (i * CELL) / 2, bottomY)

    const barRight = BOARD_W - 2 * CELL
    const barWidth = (7 * CELL * this.timeLeft) / (TIME_PER_LIFE * FPS)
    fill(this.isTimeLow() ? COLORS.TIME_BAR_LOW : COLORS.TIME_BAR)
    rect(barRight - barWidth, bottomY + CELL / 2, barWidth, CELL / 2)
    drawText('TIME', barRight, bottomY + CELL / 2, FONT_COLORS.YELLOW)

    const message = this.stateMessage()
    if (message != null) {
      const middleY = HUD_TOP + 6 * CELL
      const width = message.length * FONT_SIZE
      fill(COLORS.ROAD)
      rect((BOARD_W - width) / 2 - 4, middleY, width + 8, CELL)
      drawTextCentered(message, middleY + (CELL - FONT_SIZE) / 2, FONT_COLORS.RED)
    }
    pop()
  }

  stateMessage() {
    if (this.state == GAME_STATES.WON) return 'YOU WON'
    if (this.state == GAME_STATES.GAME_OVER) return 'GAME OVER'
    return null
  }

  checkCollisions() {
    if (!this.frog.alive) return

    const centerX = this.frog.centerX()
    if (centerX < 0 || centerX > BOARD_W) {
      this.killFrog(FROG_DEATH.WATER)
      return
    }

    const lane = this.lanes[this.frog.row()]
    this.frog.ridingLog = lane.rideFor(this.frog)
    const result = lane.checkFrog(this.frog)

    if (result == FROG_RESULT.DIE) {
      this.killFrog(lane.deathCause())
    } else if (result == FROG_RESULT.HOME) {
      this.addScore(HOLE_POINTS + this.timeBonus() + lane.takeBonus())
      playSound('Homed')
      this.respawnFrog()
    } else if (result == FROG_RESULT.WIN) {
      this.addScore(HOLE_POINTS + this.timeBonus() + lane.takeBonus() + WIN_POINTS)
      this.setState(GAME_STATES.WON)
    }
  }

  /**
   * Mata a la rana con la causa indicada, reproduce el sonido correspondiente y
   * pasa la partida a DYING. Única ruta hacia la animación de muerte.
   * @param {string} cause - FROG_DEATH.ROAD | WATER | TIME.
   * @returns {void}
   */
  killFrog(cause) {
    this.frog.die(cause)
    playSound(DEATH_SOUNDS[cause])
    this.setState(GAME_STATES.DYING)
  }

  loseLife() {
    this.lives--
    if (this.lives <= 0) {
      this.setState(GAME_STATES.GAME_OVER)
    } else {
      this.respawnFrog()
      this.setState(GAME_STATES.PLAYING)
    }
  }

  respawnFrog() {
    this.frog = new Frog(createVector(FROG_X_OFFSET + CELL * START_COL, CELL * START_ROW), CELL)
    this.timeLeft = TIME_PER_LIFE * FPS
    this.bestRow = START_ROW
  }

  isOver() {
    return this.state == GAME_STATES.WON || this.state == GAME_STATES.GAME_OVER
  }

  returnToMenu() {
    this.menu.open(MENU_PAGES.MAIN)
    this.setState(GAME_STATES.MENU)
  }

  startGame() {
    this.setState(GAME_STATES.PLAYING)
    this.lives = START_LIVES
    this.score = 0
    this.extraLifeAwarded = false
    this.lanes = buildLanes()
    this.respawnFrog()
  }
}
