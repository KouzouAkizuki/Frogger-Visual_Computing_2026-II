const FROG_RESULT = { OK: 'OK', DIE: 'DIE', HOME: 'HOME', WIN: 'WIN' }

function randomFlyWait() {
  return (
    FLY_WAIT_MIN_FRAMES + Math.floor(Math.random() * (FLY_WAIT_MAX_FRAMES - FLY_WAIT_MIN_FRAMES))
  )
}

class Lane {
  constructor() {
    this.row = 0
    this.entities = []
  }

  build(row) {
    this.row = row
    this.entities = []
  }

  update() {
    for (const entity of this.entities) entity.update()
  }

  draw() {
    this.drawBackground()
    for (const entity of this.entities) entity.draw()
  }

  drawBackground() {
    throw new Error('Lane.drawBackground() debe implementarse en la subclase')
  }

  /**
   * Regla de la fila para la rana. Contrato cerrado: Game solo conoce
   * FROG_RESULT y nunca inspecciona el estado interno de la fila.
   * @param {Frog} frog
   * @returns {string} FROG_RESULT.OK | DIE | HOME | WIN
   */
  checkFrog(frog) {
    return FROG_RESULT.OK
  }

  deathCause() {
    return FROG_DEATH.ROAD
  }

  takeBonus() {
    return 0
  }

  /**
   * Devuelve la entidad que transporta a la rana, o null si ninguna la cubre.
   * En la base no hay plataformas: la rana nunca monta nada.
   * @param {Frog} frog
   * @returns {(Log|null)}
   */
  rideFor(frog) {
    return null
  }

  fillRow(c) {
    noStroke()
    fill(c)
    rect(0, this.row * CELL, BOARD_W, CELL)
  }

  buildPattern(loopCells, pattern, make) {
    this.validatePattern(loopCells, pattern)

    const loopLength = loopCells * CELL
    for (const entry of pattern) {
      let px = entry.x * CELL
      if (px >= BOARD_W) px -= loopLength
      this.entities.push(make(createVector(px, this.row * CELL), entry.w * CELL, loopLength, entry))
    }
  }

  /**
   * Valida que el patrón sea construible: loopCells debe cubrir la pista más la
   * entidad más ancha (para el wrap) y ninguna entidad puede salirse de la pista
   * ni solaparse con la siguiente tras ordenarlas por x.
   * @param {number} loopCells - Celdas del bucle de entities de la fila.
   * @param {Array<{x: number, w: number}>} pattern - Entradas del patrón.
   * @returns {void}
   * @throws {Error} Si el patrón es inválido (fila mal definida).
   */
  validatePattern(loopCells, pattern) {
    const widest = Math.max(...pattern.map((e) => e.w))
    if (loopCells < COLS + widest)
      throw new Error(
        `Fila ${this.row}: loopCells (${loopCells}) debe ser >= ${COLS + widest} (COLS + entidad más ancha)`,
      )

    const sorted = [...pattern].sort((a, b) => a.x - b.x)
    for (let i = 0; i < sorted.length; i++) {
      const current = sorted[i]
      const next = sorted[(i + 1) % sorted.length]
      const nextX = i + 1 < sorted.length ? next.x : next.x + loopCells
      if (current.x < 0 || current.x >= loopCells || current.x + current.w > nextX)
        throw new Error(
          `Fila ${this.row}: la entidad en x=${current.x} se sale de la pista o se solapa con la siguiente`,
        )
    }
  }
}

class SafeLane extends Lane {
  constructor() {
    super()
  }

  drawBackground() {
    for (let x = 0; x < BOARD_W; x += CELL) drawSprite('sidewalk', x, this.row * CELL)
  }
}

class HomeLane extends Lane {
  constructor(holes) {
    super()
    this.holes = holes
    this.filled = holes.map(() => false)
    this.resetFly()
  }

  build(row) {
    super.build(row)
    this.filled = this.holes.map(() => false)
    this.resetFly()
  }

  resetFly() {
    this.flyHole = -1
    this.flyTimer = randomFlyWait()
    this.bonus = 0
  }

  update() {
    this.flyTimer--
    if (this.flyTimer > 0) return

    if (this.flyHole != -1) {
      this.flyHole = -1
      this.flyTimer = randomFlyWait()
      return
    }

    const free = this.holes.map((_, i) => i).filter((i) => !this.filled[i])
    if (free.length > 0) {
      this.flyHole = free[Math.floor(Math.random() * free.length)]
      this.flyTimer = FLY_STAY_FRAMES
    } else {
      this.flyTimer = randomFlyWait()
    }
  }

  drawBackground() {
    const top = this.row * CELL - CELL / 2
    for (let x = 0; x < BOARD_W; x += CELL / 2) drawSprite('home_bush_edge', x, top)

    noStroke()
    fill(COLORS.WATER)
    for (let i = 0; i < this.holes.length; i++) {
      const x = this.holeX(i)
      drawSprite('home_bush', x - CELL / 2, top)
      rect(x, this.row * CELL, CELL, CELL)
      if (this.filled[i]) drawSprite('home_frog', x, this.row * CELL)
      else if (i == this.flyHole) drawSprite('home_fly', x, this.row * CELL)
    }
  }

  /**
   * Regla de la fila de metas: si el centro de la rana cae en un hueco libre lo
   * ocupa (HOME, o WIN al llenar el quinteto); fuera de un hueco o en uno ya
   * ocupado, muere. Concede el bonus de la mosca si estaba presente.
   * @param {Frog} frog
   * @returns {string} FROG_RESULT.DIE | HOME | WIN
   */
  checkFrog(frog) {
    const hole = this.holeAt(frog.centerX())
    if (hole == -1 || this.filled[hole]) return FROG_RESULT.DIE

    this.filled[hole] = true
    if (hole == this.flyHole) {
      this.bonus = FLY_POINTS
      this.flyHole = -1
      this.flyTimer = randomFlyWait()
    }
    return this.allFilled() ? FROG_RESULT.WIN : FROG_RESULT.HOME
  }

  takeBonus() {
    const points = this.bonus
    this.bonus = 0
    return points
  }

  allFilled() {
    return this.filled.every((filled) => filled)
  }

  holeX(i) {
    return FROG_X_OFFSET + this.holes[i] * CELL
  }

  holeAt(x) {
    return this.holes.findIndex((_, i) => x >= this.holeX(i) && x <= this.holeX(i) + CELL)
  }
}

class RoadLane extends Lane {
  constructor(direction, speed, loopCells, pattern, sprite) {
    super()
    this.direction = direction
    this.speed = speed
    this.loopCells = loopCells
    this.pattern = pattern
    this.sprite = sprite
  }

  build(row) {
    super.build(row)
    this.buildPattern(
      this.loopCells,
      this.pattern,
      (position, width, loopLength) =>
        new Vehicle(
          position,
          width,
          CELL,
          this.speed,
          createVector(this.direction, 0),
          loopLength,
          this.sprite,
        ),
    )
  }

  drawBackground() {
    this.fillRow(COLORS.ROAD)
  }

  /**
   * Regla de la fila de tráfico: la rana muere si su hitbox solapa cualquier
   * vehículo; si no, la fila la deja pasar.
   * @param {Frog} frog
   * @returns {string} FROG_RESULT.OK | DIE
   */
  checkFrog(frog) {
    for (const vehicle of this.entities) {
      if (rectsOverlap(frog.hitbox(), vehicle.bounds())) return FROG_RESULT.DIE
    }
    return FROG_RESULT.OK
  }
}

class RiverLane extends Lane {
  constructor(direction, speed, loopCells, pattern, Platform = Log) {
    super()
    this.direction = direction
    this.speed = speed
    this.loopCells = loopCells
    this.pattern = pattern
    this.Platform = Platform
  }

  build(row) {
    super.build(row)
    this.buildPattern(this.loopCells, this.pattern, (position, width, loopLength, entry) => {
      const Plataforma = entry.Platform || this.Platform
      return new Plataforma(
        position,
        width,
        CELL,
        this.speed,
        createVector(this.direction, 0),
        loopLength,
      )
    })
  }

  drawBackground() {
    this.fillRow(COLORS.WATER)
  }

  /**
   * Devuelve la plataforma (tronco o tortuga) que transporta a la rana, o null.
   * Game lo escribe en frog.ridingLog; el arrastre lo aplica Frog.update().
   * @param {Frog} frog
   * @returns {(Log|null)}
   */
  rideFor(frog) {
    return this.entities.find((log) => log.carries(frog)) || null
  }

  /**
   * Regla del río: la rana sobrevive solo si monta una plataforma; si cae al
   * agua (o a un hueco entre troncos), muere por ahogamiento.
   * @param {Frog} frog
   * @returns {string} FROG_RESULT.OK | DIE
   */
  checkFrog(frog) {
    return this.rideFor(frog) ? FROG_RESULT.OK : FROG_RESULT.DIE
  }

  deathCause() {
    return FROG_DEATH.WATER
  }
}
