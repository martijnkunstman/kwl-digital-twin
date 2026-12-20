import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { InteractiveBarrier } from './InteractiveBarrier.js'
import { FLOOR_SPLIT_Y } from '../building/FloorPlan.js'

const QUARTER_TURN = Math.PI / 2
const ease = t => t * t * (3 - 2 * t)
const clamp = (v, max = 1) => Math.max(0, Math.min(v, max))

export class Door extends InteractiveBarrier {
 constructor({ level, label, x, z, yaw, width = 1.08, height = 2.25 }) {
  super()
  this.level = level
  this.label = label
  this.x = x
  this.z = z
  this.yaw = yaw
  this.width = width
  this.height = height
  this.hingeX = x - Math.cos(yaw) * width / 2
  this.hingeZ = z + Math.sin(yaw) * width / 2

  this.root = new T.Group()
  this.t = 1
  this.goal = 1
  this.auto = 0
  this.paused = false
  this.opened = this.pose(1)
  this.edge = this.opened
 }

 mount(parent, materials) {
  const pieces = new Map()
  const addPart = (m, u, y, v, geo, rx = 0, rz = 0) => {
   if (!pieces.has(m)) pieces.set(m, [])
   pieces.get(m).push(geo.rotateX(rx).rotateZ(rz).translate(u, y, v))
  }
  const addBox = (m, u, y, v, a, b, c) => addPart(m, u, y, v, new T.BoxGeometry(a, b, c))
  const addPin = (u, y, v, r, h, rx = 0, rz = 0, m = materials.steel) =>
   addPart(m, u, y, v, new T.CylinderGeometry(r, r, h, 12), rx, rz)

  this.buildLeaf(addBox, addPin, materials)
  this.buildHandles(addPin, materials)

  for (const [m, parts] of pieces) {
   const mesh = new T.Mesh(mergeGeometries(parts), m)
   mesh.receiveShadow = true
   this.root.add(mesh)
  }
  parent.add(this.root)
  this.apply(1)
  return this
 }

 buildLeaf(_addBox, _addPin, _materials) {
  throw new Error('Subclasses must implement buildLeaf()')
 }

 buildHandles(_addPin, _materials) {
  throw new Error('Subclasses must implement buildHandles()')
 }

 pose(_t) {
  throw new Error('Subclasses must implement pose(t)')
 }

 apply(t) {
  this.t = t
  this.edge = this.pose(t)
  this.root.position.set(this.edge.x, 0, this.edge.z)
  this.root.rotation.y = this.edge.angle
 }

 toggle() {
  this.goal = 1 - this.goal
  this.auto = 0
 }

 requestOpen(holdSeconds = 1.9) {
  this.goal = 1
  this.auto = holdSeconds
  return this.t < 1
 }

 distanceTo(x, z, edge = this.edge) {
  const dx = x - edge.x
  const dz = z - edge.z
  const u = clamp(dx * edge.c + dz * edge.s, edge.w)
  return Math.hypot(dx - u * edge.c, dz - u * edge.s)
 }

 isBlocked(x, z, y, radius, planning = false) {
  const level = y > FLOOR_SPLIT_Y ? 2 : 1
  if (this.level !== level || Math.abs(x - this.x) > 2 || Math.abs(z - this.z) > 2) return false
  return this.distanceTo(x, z, planning ? this.opened : this.edge) < radius + .032
 }

 intersectsPath(agent) {
  if (this.level !== 2 || Math.hypot(agent.x - this.x, agent.z - this.z) > 2.05) return false
  const c = Math.cos(this.yaw)
  const s = Math.sin(this.yaw)
  let a = agent
  let len = 0
  for (const b of agent.path) {
   const from = (a.x - this.x) * s + (a.z - this.z) * c
   const to = (b.x - this.x) * s + (b.z - this.z) * c
   const dist = Math.hypot(b.x - a.x, b.z - a.z)
   if (from * to <= 0 && from !== to) {
    const t = from / (from - to)
    if (len + t * dist < 2.1 && Math.hypot(a.x + (b.x - a.x) * t - this.x, a.z + (b.z - a.z) * t - this.z) < .56) {
     return true
    }
   }
   len += dist
   if (len > 2.1) break
   a = b
  }
  return false
 }

 update(dt, nearby, player) {
  if (this.auto > 0) {
   this.auto = Math.max(0, this.auto - dt)
   if (!this.auto) this.goal = 0
  }
  this.paused = false
  if (this.t === this.goal) return
  const nextT = clamp(this.t + Math.sign(this.goal - this.t) * dt / .86)
  const nextEdge = this.pose(nextT)
  this.paused = nearby.some(p => {
   const gap = this.distanceTo(p.x, p.z, nextEdge)
   return gap < (p === player ? .25 : .30) && gap < this.distanceTo(p.x, p.z, this.edge)
  })
  if (!this.paused) this.apply(nextT)
 }

 getPrompt() {
  return this.label + ' · ' + (this.paused ? 'Stap opzij' : this.goal ? 'Deur sluiten' : 'Deur openen')
 }
}

export class HingedDoor extends Door {
 constructor({ glazed = false, ...options }) {
  super({ ...options, height: glazed ? 2.12 : 2.25 })
  this.glazed = glazed
 }

 buildLeaf(addBox, addPin, { paint, glass }) {
  const { width: w, height } = this
  if (this.glazed) {
   addBox(glass, w / 2, height / 2, 0, w - .06, height - .13, .014)
   for (const u of [.027, w - .027]) addBox(paint, u, height / 2, 0, .054, height, .054)
   for (const y of [.062, height - .045]) addBox(paint, w / 2, y, 0, w, y < 1 ? .124 : .09, .055)
  } else {
   addBox(paint, w / 2, 1.14, 0, w, 2.25, .049)
   for (const h of [.23, 1.75, 2.04]) addPin(.01, h, -.024, .012, .113)
  }
 }

 buildHandles(addPin, { black }) {
  const u = this.width - .092
  for (const s of [-1, 1]) {
   addPin(u, 1.04, s * .03, .032, .014, QUARTER_TURN)
   addPin(u, .95, s * .03, .025, .014, QUARTER_TURN)
   addPin(u, .95, s * .038, .007, .004, QUARTER_TURN, 0, black)
   addPin(u, 1.04, s * .06, .014, .067, QUARTER_TURN)
   addPin(u - .058, 1.04, s * .094, .012, .14, 0, QUARTER_TURN)
  }
 }

 pose(t) {
  const angle = this.yaw + QUARTER_TURN * ease(t)
  return {
   x: this.hingeX - Math.sin(this.yaw) * .067,
   z: this.hingeZ - Math.cos(this.yaw) * .067,
   c: Math.cos(angle),
   s: -Math.sin(angle),
   w: this.width,
   angle
  }
 }
}

export class SlidingDoor extends Door {
 constructor(options) {
  super({ ...options, height: 2.59 })
 }

 buildLeaf(addBox, _addPin, { paint, glass }) {
  const { width: w, height } = this
  addBox(glass, w / 2, height / 2, 0, w - .06, height - .13, .014)
  for (const u of [.027, w - .027]) addBox(paint, u, height / 2, 0, .054, height, .054)
  for (const y of [.062, height - .045]) addBox(paint, w / 2, y, 0, w, y < 1 ? .124 : .09, .055)
  for (const y of [1.01, 1.07]) addBox(paint, w / 2, y, 0, w, .027, .02)
 }

 buildHandles(addPin) {
  const u = this.width - .092
  for (const s of [-1, 1]) {
   addPin(u, 1.12, s * .081, .014, .45)
   for (const y of [.93, 1.31]) addPin(u, y, s * .047, .012, .074, QUARTER_TURN)
  }
 }

 pose(t) {
  return {
   x: this.hingeX - 1.18 * ease(t),
   z: this.hingeZ + .068,
   c: Math.cos(this.yaw),
   s: -Math.sin(this.yaw),
   w: this.width,
   angle: this.yaw
  }
 }
}
