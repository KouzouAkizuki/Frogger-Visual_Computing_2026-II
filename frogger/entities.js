class MovingEntity {
  constructor(position, entity_width, entity_height, speed, direction, loopLength) {
    this.position = position
    this.entity_width = entity_width
    this.entity_height = entity_height
    this.direction = direction
    this.speed = speed
    this.loopLength = loopLength
    this.age = 0
  }

  update() {
    let velocity = p5.Vector.mult(this.direction, this.speed)
    this.position.add(velocity)
    this.keepInBounds()
    this.age++
  }

  keepInBounds() {
    if (this.direction.x > 0 && this.position.x >= BOARD_W) {
      this.position.x -= this.loopLength
    } else if (this.direction.x < 0 && this.position.x < BOARD_W - this.loopLength) {
      this.position.x += this.loopLength
    }
  }

  bounds() {
    return { x: this.position.x, y: this.position.y, w: this.entity_width, h: this.entity_height }
  }

  cells() {
    return this.entity_width / CELL
  }

  draw() {
    push()
    noStroke()
    fill(128, 128, 128)
    rect(this.position.x, this.position.y, this.entity_width, this.entity_height)
    pop()
  }
}

class Vehicle extends MovingEntity {
  constructor(position, vehicle_width, vehicle_height, speed, direction, loopLength, sprite) {
    super(position, vehicle_width, vehicle_height, speed, direction, loopLength)
    this.sprite = sprite
  }

  draw() {
    drawSprite(this.sprite, this.position.x, this.position.y, this.entity_width, this.entity_height)
  }
}

class Log extends MovingEntity {
  constructor(position, log_width, log_height, speed, direction, loopLength) {
    super(position, log_width, log_height, speed, direction, loopLength)
  }

  carries(frog) {
    const centerX = frog.centerX()
    return centerX >= this.position.x && centerX <= this.position.x + this.entity_width
  }

  draw() {
    const last = this.cells() - 1
    for (let i = 0; i <= last; i++) {
      const part = i == 0 ? 'log_left' : i == last ? 'log_right' : 'log_middle'
      drawSprite(part, this.position.x + i * CELL, this.position.y)
    }
  }
}

const TURTLE_FRAMES = ['turtle_1', 'turtle_2', 'turtle_3']

class Turtle extends Log {
  draw() {
    const frame = TURTLE_FRAMES[Math.floor(this.age / TURTLE_FRAME_TIME) % TURTLE_FRAMES.length]
    for (let i = 0; i < this.cells(); i++)
      drawSprite(frame, this.position.x + i * CELL, this.position.y)
  }
}

const TURTLE_DIVE_SPRITES = ['turtle_dive_1', 'turtle_dive_2']
const TURTLE_UNDER = TURTLE_DIVE_SPRITES.length + 1

const DIVE_SEGMENTS = [
  { frames: () => TURTLE_SURFACE_FRAMES, level: () => 0 },
  {
    frames: () => TURTLE_DIVE_FRAMES,
    level: (t, steps) => 1 + Math.floor((t * steps) / TURTLE_DIVE_FRAMES),
  },
  { frames: () => TURTLE_UNDER_FRAMES, level: () => TURTLE_UNDER },
  {
    frames: () => TURTLE_DIVE_FRAMES,
    level: (t, steps) => steps - Math.floor((t * steps) / TURTLE_DIVE_FRAMES),
  },
]

class DivingTurtle extends Turtle {
  diveLevel() {
    const steps = TURTLE_DIVE_SPRITES.length
    const cycle = DIVE_SEGMENTS.reduce((total, seg) => total + seg.frames(), 0)
    let t = this.age % cycle

    for (const seg of DIVE_SEGMENTS) {
      if (t < seg.frames()) return seg.level(t, steps)
      t -= seg.frames()
    }
    return 0
  }

  isUnder() {
    return this.diveLevel() == TURTLE_UNDER
  }

  carries(frog) {
    return !this.isUnder() && super.carries(frog)
  }

  draw() {
    const level = this.diveLevel()
    if (level == 0) {
      super.draw()
    } else if (level != TURTLE_UNDER) {
      for (let i = 0; i < this.cells(); i++)
        drawSprite(TURTLE_DIVE_SPRITES[level - 1], this.position.x + i * CELL, this.position.y)
    }
  }
}
