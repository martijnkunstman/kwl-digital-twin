import * as T from 'three'
import { InteractiveBarrier } from './InteractiveBarrier.js'
import { FLOOR_SPLIT_Y } from '../building/FloorPlan.js'

// The suspension pins are at the centre of each leaf, directly under the
// existing ceiling track. Alternate leaves share an outward hinge axis.
export class FoldingWall extends InteractiveBarrier {
 constructor(upper, material) {
  super()
  this.trackX = 20.45
  this.leafCount = 14
  this.north = 7.342
  this.south = 15.42
  this.leafLength = (this.south - this.north) / this.leafCount
  this.foldedAngle = Math.acos(.112 / this.leafLength)
  this.leafRadius = .042

  const body = material(0xdcdad1)
  const aluminium = material(0x999995)
  const seal = material(0x454441)
  const inset = material(0xc9c7bc)
  const black = material(0x262724)
  aluminium.roughness = .34
  this.lamp = material(0x7fdb9e)

  const cube = new T.BoxGeometry()
  this.root = new T.Group()
  this.root.name = 'W205 / W206'
  upper.add(this.root)

  const addBox = (x, y, z, w, h, d, m) => {
   const b = new T.Mesh(cube, m)
   b.position.set(x, y, z)
   b.scale.set(w, h, d)
   b.castShadow = b.receiveShadow = true
   this.root.add(b)
   return b
  }

  for (const z of [7.236, 15.46]) {
   addBox(this.trackX, 1.375, z, .144, 2.75, z < this.south ? .212 : .08, aluminium)
   addBox(this.trackX, 1.37, z, .151, 2.718, z < this.south ? .186 : .059, body)
  }
  for (const s of [-1, 1]) {
   const z = 7.286
   addBox(this.trackX + s * .081, 1.16, z, .024, .153, .104, inset)
   addBox(this.trackX + s * .095, 1.16, z, .009, .132, .086, black)
   addBox(this.trackX + s * .102, 1.152, z, .01, .081, .063, aluminium)
   addBox(this.trackX + s * .109, 1.151, z, .006, .003, .055, seal)
   addBox(this.trackX + s * .102, 1.212, z, .007, .008, .042, this.lamp)
  }

  // Each material has one instanced batch shared by the entire moving stack.
  this.batches = new Map()
  const tmp = new T.Object3D()
  const addPart = (i, x, y, z, w, h, d, m) => {
   tmp.position.set(x, y, z)
   tmp.scale.set(w, h, d)
   tmp.updateMatrix()
   if (!this.batches.has(m)) this.batches.set(m, [])
   this.batches.get(m).push({ i, local: tmp.matrix.clone() })
  }

  const L = this.leafLength
  for (let i = 0; i < this.leafCount; i++) {
   addPart(i, 0, 1.379, 0, .065, 2.643, L - .077, body)
   for (const s of [-1, 1]) {
    addPart(i, 0, 1.378, s * (L / 2 - .043), .069, 2.653, .019, aluminium)
    addPart(i, 0, 1.378, s * (L / 2 - .023), .055, 2.65, .022, seal)
    addPart(i, 0, 1.379 + 1.311 * s, 0, .072, .037, L - .067, inset)
    addPart(i, 0, 1.379 + 1.343 * s, 0, .062, .032, L - .074, seal)
    if (i === this.leafCount - 1) {
     addPart(i, s * .035, 1.084, -.139, .009, .261, .063, seal)
     addPart(i, s * .047, 1.084, -.139, .014, .206, .014, aluminium)
     for (const dy of [-.094, .094]) addPart(i, s * .04, 1.084 + dy, -.139, .018, .016, .028, aluminium)
    }
   }
   addPart(i, 0, 2.734, 0, .034, .064, .045, aluminium)
   addPart(i, 0, 1.379, -L / 2, .048, 2.686, .048, seal)
   for (const y of [.264, 1.377, 2.49]) addPart(i, 0, y, -L / 2, .051, .131, .051, aluminium)
  }

  for (const [m, instances] of this.batches) {
   const b = new T.InstancedMesh(cube, m, instances.length)
   b.instanceMatrix.setUsage(T.DynamicDrawUsage)
   b.receiveShadow = true
   b.boundingSphere = new T.Sphere(new T.Vector3(this.trackX, 1.37, 11.38), 4.6)
   this.root.add(b)
   instances.batch = b
  }

  this.transforms = Array.from({ length: this.leafCount }, () => new T.Matrix4())
  this.worldMatrix = new T.Matrix4()
  this.angle = this.foldedAngle
  this._closed = false
  this._paused = false
  this.pose()
 }

 get closed() { return this._closed }
 get paused() { return this._paused }
 get moving() { return !this._paused && this.angle !== (this._closed ? 0 : this.foldedAngle) }
 get isBlockingPlanning() { return this._closed || this.moving || this._paused }

 toggle() {
  this._closed = !this._closed
  this._paused = false
  this.pose()
 }

 pose() {
  const dz = this.leafLength * Math.cos(this.angle)
  for (let i = 0; i < this.leafCount; i++) {
   this.transforms[i].makeRotationY(i % 2 ? -this.angle : this.angle)
   this.transforms[i].setPosition(this.trackX, 0, this.south - (i + .5) * dz)
  }
  for (const list of this.batches.values()) {
   list.forEach(({ i, local }, k) =>
    list.batch.setMatrixAt(k, this.worldMatrix.multiplyMatrices(this.transforms[i], local))
   )
   list.batch.instanceMatrix.needsUpdate = true
  }
  this.lamp.emissive.setHex(this._paused ? 0xff6309 : this._closed ? 0xb73716 : 0x28cf65)
 }

 distanceAt(x, z, a = this.angle) {
  const dx = x - this.trackX
  const c = Math.cos(a)
  const s = Math.sin(a)
  let d = Infinity
  for (let i = 0; i < this.leafCount; i++) {
   const dz = z - this.south + (i + .5) * this.leafLength * c
   const t = i % 2 ? -s : s
   const u = dx * c - dz * t
   const v = Math.max(0, Math.abs(dx * t + dz * c) - this.leafLength / 2)
   d = Math.min(d, u * u + v * v)
  }
  return Math.sqrt(d)
 }

 blocked(x, z, r = .21) {
  if (Math.abs(x - this.trackX) > .36 + r || z < this.north - r - .22 || z > this.south + r + .1) return false
  if (Math.abs(x - this.trackX) < .105 + r && (z < this.north + r || z > this.south - r)) return true
  return this.distanceAt(x, z, this.angle) < r + this.leafRadius
 }

 isBlocked(x, z, y, r = .21, planning = false) {
  if (y <= FLOOR_SPLIT_Y || x <= 19.5 || x >= 21.4 || z <= 6.7) return false
  if (planning) {
   // Leave the entire swept area out of the route while panels are moving.
   return z > 7.12 - r && z < 15.6 + r && Math.abs(x - this.trackX) < .42 + r && (this._closed || this.moving || z > 12.55 - r)
  }
  return this.blocked(x, z, r)
 }

 isInRebakeZone(x, z) {
  return Math.abs(x - this.trackX) < 1 && z > 6.70
 }

 escapeWaypoint(x, z, targetX) {
  if (Math.abs(x - this.trackX) >= .79 || z <= 7.45) return null
  const side = x === this.trackX ? Math.sign(targetX - this.trackX) : Math.sign(x - this.trackX)
  return { x: this.trackX + side * .96, z }
 }

 update(dt, occupants = []) {
  const goal = this._closed ? 0 : this.foldedAngle
  if (this.angle === goal) return
  const wasPaused = this._paused
  const start = this.angle
  this._paused = false
  // Small angular increments also cover a stalled frame without tunnelling.
  for (let remaining = Math.min(dt * .29, Math.abs(goal - this.angle)); remaining > 1e-10;) {
   const step = Math.min(remaining, .0028)
   const next = step >= Math.abs(goal - this.angle) - 1e-10 ? goal : this.angle + Math.sign(goal - this.angle) * step
   if (occupants.some(({ x, z }) => {
    if (Math.abs(x - this.trackX) > .7 || z < 7 || z > 15.8) return false
    const d = this.distanceAt(x, z, next)
    return d < .31 && d < this.distanceAt(x, z, this.angle) - 1e-9
   })) {
    this._paused = true
    break
   }
   this.angle = next
   remaining -= step
  }
  if (start !== this.angle || this._paused !== wasPaused) this.pose()
 }

 getPrompt() {
  if (this._paused) return 'Wand gepauzeerd · Maak ruimte'
  if (this.moving) return this._closed ? 'Wand sluit · Omkeren' : 'Wand opent · Omkeren'
  return this._closed ? 'Vouwwand openen' : 'Vouwwand sluiten'
 }
}
