import { FLOOR_HEIGHT } from '../building/FloorPlan.js'

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

export class PedestrianAgent {
 constructor({ route, heading, pace }) {
  this.x = route[0][0]
  this.z = route[0][1]
  this.heading = heading
  this.speed = 0
  this.pace = pace
  this.route = route
  this.index = 1
  this.path = []
  this.wait = 0
  this.retry = 0
  this.visits = 0
  this.stalled = 0
 }

 resetPath() {
  this.path = []
  this.retry = 0
  this.stalled = 0
 }

 step(dt, grid, others, clear, fittings, split) {
  this.wait = Math.max(0, this.wait - dt)
  this.retry -= dt

  while (this.path.length && distance(this, this.path[0]) < .075) this.path.shift()

  const [tx, tz, rest] = this.route[this.index]
  if (!this.wait && Math.hypot(tx - this.x, tz - this.z) < .11) {
   this.index = (this.index + 1) % this.route.length
   if (!this.index) this.index = 1
   this.wait = rest
   this.path = []
   this.visits++
   this.stalled = 0
  }

  // An actor already between the rooms must clear the track before the
  // split navigation grid can provide a route out through the hallway.
  if (split) {
   const escape = fittings?.wall?.escapeWaypoint
    ? fittings.wall.escapeWaypoint(this.x, this.z, tx)
    : (Math.abs(this.x - 20.45) < .79 && this.z > 7.45
     ? { x: 20.45 + (this.x === 20.45 ? Math.sign(tx - 20.45) : Math.sign(this.x - 20.45)) * .96, z: this.z }
     : null)
   if (escape) {
    this.path = [escape]
    this.wait = 0
   }
  }

  if (!this.wait && !this.path.length && this.retry <= 0) {
   this.path = grid.findPath(this, tx, tz, others)
   this.retry = .34
   // A visitor can occupy a destination indefinitely. Skip a blocked stop.
   this.stalled = (this.stalled || 0) + 1
   if (this.stalled > 13) {
    this.index = this.index % (this.route.length - 1) + 1
    this.stalled = 0
    this.path = []
   }
  }

  if (this.path.length && fittings?.requestPassage(this)) {
   this.speed = 0
   return
  }

  const target = this.path[0]
  let desired = 0
  if (target) {
   const angle = Math.atan2(target.x - this.x, target.z - this.z) - this.heading
   const turn = Math.atan2(Math.sin(angle), Math.cos(angle))
   this.heading += Math.max(-4 * dt, Math.min(4 * dt, turn))
   desired = this.pace * Math.min(1, Math.hypot(tx - this.x, tz - this.z) * 2.1) * Math.max(0, Math.cos(turn))
  }
  this.speed += (desired - this.speed) * (1 - Math.exp(-dt * 9))
  if (!target) return

  const remaining = distance(target, this)
  const ux = (target.x - this.x) / remaining
  const uz = (target.z - this.z) / remaining
  const blocked = others.some(o => {
   const dx = o.x - this.x
   const dz = o.z - this.z
   const ahead = Math.min(remaining, .3, dx * ux + dz * uz)
   return ahead > 0 && Math.hypot(dx - ahead * ux, dz - ahead * uz) < .52
  })

  const nx = this.x + ux * this.speed * dt
  const nz = this.z + uz * this.speed * dt
  if (blocked || !clear(nx, nz, FLOOR_HEIGHT, .26)) {
   this.path = []
   this.speed = 0
  } else {
   this.x = nx
   this.z = nz
  }
 }
}
