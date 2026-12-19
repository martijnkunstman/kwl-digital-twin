import * as T from 'three'
import { FLOOR_HEIGHT } from '../building/FloorPlan.js'
import { TouchInputController } from '../ui/TouchInputController.js'

export class PlayerController {
 constructor({ collisions, canvas, hintElement, searchParams = new URLSearchParams(location.search) }) {
  this.collisions = collisions
  this.canvas = canvas
  this.hint = hintElement

  this.x = +(searchParams.get('x') ?? 7.12)
  this.z = +(searchParams.get('z') ?? -.28)
  const initialBase = collisions.floorBaseY(searchParams.get('floor') === '1' ? 1 : 2)
  this.base = collisions.getElevation(this.x, this.z, initialBase)
  this.yaw = +(searchParams.get('a') ?? 1.607)
  this.pitch = +(searchParams.get('p') ?? -.085)
  this.vx = 0
  this.vz = 0
  this.keys = {}
  this.drag = false

  this.touch = new TouchInputController(canvas, (dx, dy) => this.turn(dx, dy))

  this._onKeyDown = e => {
   this.keys[e.code] = true
   if (this.hint) this.hint.style.opacity = 0
  }
  this._onKeyUp = e => {
   this.keys[e.code] = false
  }
  this._onBlur = () => {
   this.keys = {}
   this.drag = false
  }
  this._onPointerDown = e => {
   if (e.pointerType === 'mouse') {
    this.drag = true
    if (this.hint) this.hint.style.opacity = 0
    this.canvas.requestPointerLock?.()?.catch(() => {})
   }
  }
  this._onPointerUp = e => {
   if (e.pointerType === 'mouse') this.drag = false
  }
  this._onPointerMove = e => {
   if (e.pointerType === 'mouse' && (document.pointerLockElement || this.drag)) {
    this.turn(e.movementX * .00235, e.movementY * .00235)
   }
  }

  addEventListener('keydown', this._onKeyDown)
  addEventListener('keyup', this._onKeyUp)
  addEventListener('blur', this._onBlur)
  canvas.addEventListener('pointerdown', this._onPointerDown)
  addEventListener('pointerup', this._onPointerUp)
  addEventListener('pointermove', this._onPointerMove)
 }

 turn(dx, dy) {
  this.yaw -= dx
  this.pitch = T.MathUtils.clamp(this.pitch - dy, -1.47, 1.47)
 }

 position() {
  return { x: this.x, z: this.z, base: this.base }
 }

 advance(dx, dz) {
  if (this.collisions.isClear(this.x + dx, this.z, this.base)) this.x += dx
  if (this.collisions.isClear(this.x, this.z + dz, this.base)) this.z += dz
  this.base = this.collisions.getElevation(this.x, this.z, this.base)
 }

 teleport(x, z, yaw, pitch = -.085, floor = 2) {
  this.x = x
  this.z = z
  this.yaw = yaw
  this.pitch = pitch
  this.base = this.collisions.getElevation(x, z, this.collisions.floorBaseY(floor))
  this.vx = 0
  this.vz = 0
 }

 update(dt) {
  const { keys, touch } = this
  this.yaw += ((+!!keys.ArrowLeft) - (+!!keys.ArrowRight)) * dt * 1.65
  let forward = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0)
  let right = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0)
  forward += touch.forward
  right += touch.right

  const baseSpeed = this.z < -7.95
   ? 1.04
   : (this.base > 0 && this.base < FLOOR_HEIGHT ? 1.14 : keys.ShiftLeft ? 3.3 : 1.57)
  const speed = baseSpeed / Math.max(1, Math.hypot(forward, right))
  const k = 1 - Math.exp(-dt * 11)
  this.vx += ((right * Math.cos(this.yaw) - forward * Math.sin(this.yaw)) * speed - this.vx) * k
  this.vz += ((-forward * Math.cos(this.yaw) - right * Math.sin(this.yaw)) * speed - this.vz) * k
  this.advance(this.vx * dt, this.vz * dt)
 }

 dispose() {
  removeEventListener('keydown', this._onKeyDown)
  removeEventListener('keyup', this._onKeyUp)
  removeEventListener('blur', this._onBlur)
  this.canvas.removeEventListener('pointerdown', this._onPointerDown)
  removeEventListener('pointerup', this._onPointerUp)
  removeEventListener('pointermove', this._onPointerMove)
  this.touch.dispose()
 }
}
