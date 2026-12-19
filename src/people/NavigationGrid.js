import { FLOOR_HEIGHT } from '../building/FloorPlan.js'

export class NavigationGrid {
 constructor({ step = .125, width = 265, height = 119, originX = -10, originZ = -5 } = {}) {
  this.step = step
  this.width = width
  this.height = height
  this.originX = originX
  this.originZ = originZ
  this.count = width * height
  this.cells = new Uint8Array(this.count)
  this.previous = new Int32Array(this.count)
  this.queue = new Int32Array(this.count)
 }

 worldX(index) {
  return this.originX + (index % this.width) * this.step
 }

 worldZ(index) {
  return this.originZ + Math.floor(index / this.width) * this.step
 }

 cellIndex(x, z) {
  return Math.round((z - this.originZ) / this.step) * this.width + Math.round((x - this.originX) / this.step)
 }

 bake(clear) {
  const { width, count, cells } = this
  for (let i = width; i < count - width; i++) {
   const x = this.worldX(i)
   const z = this.worldZ(i)
   if (i % width && i % width < width - 1 && clear(x, z, FLOOR_HEIGHT, .31, true)) {
    cells[i] = 1
   }
  }
 }

 rebakeWhere(clear, predicate) {
  const { count, cells } = this
  for (let i = 0; i < count; i++) {
   const x = this.worldX(i)
   const z = this.worldZ(i)
   if (predicate(x, z)) {
    cells[i] = +clear(x, z, FLOOR_HEIGHT, .31, true)
   }
  }
 }

 findPath(agent, targetX, targetZ, others) {
  const { width, cells, previous, queue } = this
  const start = this.cellIndex(agent.x, agent.z)
  const goal = this.cellIndex(targetX, targetZ)
  const open = cells.slice()

  for (const other of others) {
   const dist = Math.hypot(other.x - agent.x, other.z - agent.z)
   if (dist > 4) continue
   const center = this.cellIndex(other.x, other.z)
   const gap = Math.min(.67, dist - .035)
   for (let dz = -6; dz <= 6; dz++) {
    for (let dx = -6; dx <= 6; dx++) {
     const j = center + dz * width + dx
     if (Math.hypot(this.worldX(j) - other.x, this.worldZ(j) - other.z) < gap) open[j] = 0
    }
   }
  }

  previous.fill(-1)
  previous[start] = start
  queue[0] = start
  let head = 0
  let end = 1
  while (head < end && previous[goal] < 0) {
   const a = queue[head++]
   for (const b of [a - 1, a + 1, a - width, a + width]) {
    if (open[b] && previous[b] < 0) {
     queue[end++] = b
     previous[b] = a
    }
   }
  }
  if (previous[goal] < 0) return []

  // Collapse runs of grid cells into clear lines. Keep diagonal shortcuts
  // away from walls, especially where a door opens onto the narrow hall.
  const raw = []
  for (let i = goal; i !== start; i = previous[i]) raw.push(i)
  let a = start
  const points = []
  for (let k = raw.length - 1; k >= 0;) {
   let last = k
   for (let j = k - 1; j >= 0; j--) {
    const b = raw[j]
    const dx = this.worldX(b) - this.worldX(a)
    const dz = this.worldZ(b) - this.worldZ(a)
    const n = Math.ceil(Math.hypot(dx, dz) / .055)
    let ok = true
    for (let s = 1; s <= n; s++) {
     if (!open[this.cellIndex(this.worldX(a) + dx * s / n, this.worldZ(a) + dz * s / n)]) {
      ok = false
      break
     }
    }
    if (!ok) break
    last = j
   }
   a = raw[last]
   points.push({ x: this.worldX(a), z: this.worldZ(a) })
   k = last - 1
  }
  return points
 }
}
