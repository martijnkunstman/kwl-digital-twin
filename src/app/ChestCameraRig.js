import * as T from 'three'

// Chest mount: an asymmetric two-step gait, elastic settling and slower breathing.
export class ChestCameraRig {
 constructor(camera) {
  this.camera = camera
  this.phase = 0
  this.load = 0
  this.lean = 0
  this.tilt = 0
  this.prevYaw = undefined
  this.prevV = 0
 }

 update(dt, time, x, z, vx, vz, yaw, pitch, base = 0) {
  const { sin, cos } = Math
  const speed = Math.hypot(vx, vz)
  const smooth = 1 - Math.exp(-dt * 8)
  const steer = T.MathUtils.clamp((yaw - (this.prevYaw ?? yaw)) / Math.max(dt, .008), -4, 4)
  this.prevYaw = yaw
  this.load += (Math.min(1.45, speed / 1.82) - this.load) * smooth
  this.phase += dt * (4.35 + .82 * speed + .17 * sin(time * 1.41)) * Math.min(1, speed * 2.7)
  const side = vx * cos(yaw) - vz * sin(yaw)
  this.lean += (-.021 * side - .014 * steer - this.lean) * smooth
  this.tilt += ((speed - this.prevV) * .065 - this.tilt) * smooth
  this.prevV = speed

  const swing = this.phase + .064 * sin(this.phase * .47) + .023 * sin(this.phase * 1.77)
  const step = sin(2 * swing) + .21 * cos(4 * swing + .45) + .13 * sin(swing + .6)
  const breath = sin(time * 1.5 + .24 * sin(time * .8))
  const sway = this.load * (.046 * sin(swing) + .008 * cos(2.2 * swing)) + .005 * sin(time * .89)
  const height = 1.531 + this.load * (.026 * step - .015) + .006 * breath

  this.camera.position.set(x + sway * cos(yaw), height + base, z - sway * sin(yaw))
  const rock = this.load * (.018 * sin(swing - .39) + .004 * sin(3 * swing) + .005 * cos(swing * .42))
  this.camera.rotation.set(
   pitch - this.tilt + .0034 * breath + this.load * (.012 * cos(2 * swing - .6) + .004 * sin(3.2 * swing)),
   yaw + .004 * sin(time * .87) + this.load * .014 * sin(swing + .76),
   this.lean + rock + .005 * cos(time * 1.27) - .009,
   'YXZ'
  )
 }
}
