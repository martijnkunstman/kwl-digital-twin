import * as T from 'three'

export const FLOOR_HEIGHT = 3.2
export const FLOOR_SPLIT_Y = FLOOR_HEIGHT / 2

export class RoomSpec {
 constructor({ index, bounds, lowerDoor, upperDoor = lowerDoor, distinctUpperPartition = false, glazedUpper = false }) {
  this.index = index
  this.bounds = bounds
  this.lowerDoor = lowerDoor
  this.upperDoor = upperDoor
  this.distinctUpperPartition = distinctUpperPartition
  this.glazedUpper = glazedUpper
 }

 get left() { return this.bounds[0] }
 get top() { return this.bounds[1] }
 get right() { return this.bounds[2] }
 get bottom() { return this.bounds[3] }
 get width() { return this.right - this.left }
 get depth() { return this.bottom - this.top }
 get centerX() { return (this.left + this.right) / 2 }
 get centerZ() { return (this.top + this.bottom) / 2 }
 get isNorth() { return this.index < 3 }
 get isEastWing() { return this.index === 3 }

 code(level = 1) {
  return `W${level}.0${this.index + 1}`
 }

 doorPosition(level = 1) {
  return level === 2 ? this.upperDoor : this.lowerDoor
 }

 doorYaw() {
  if (this.isEastWing) return -Math.PI / 2
  return this.isNorth ? 0 : Math.PI
 }

 isGlazed(level) {
  return level === 2 && this.glazedUpper
 }

 partitionLevels() {
  return this.distinctUpperPartition ? [1, 2] : [0]
 }

 portalFront() {
  const [dx, dz] = this.lowerDoor
  return this.isEastWing
   ? new T.Vector3(dx, 1.4, dz)
   : new T.Vector3(this.centerX, 1.4, dz)
 }

 portalSize() {
  return new T.Vector3(this.isEastWing ? .3 : this.width, 3, this.isEastWing ? 1.6 : .3)
 }

 contains(x, z, margin = .1) {
  return x > this.left - margin && x < this.right + margin && z > this.top - margin && z < this.bottom + margin
 }
}

export class FloorPlan {
 constructor() {
  this.stair = [23.8, -1.35, 27, 4.95]
  this.lift = [10.9, .8, 14.3, 7.1]
  this.wc = [14.3, .8, 18.55, 7.1]
  this.notch = [10.9, -2.9, 14.2, -1.35]
  this.westVestibule = [-11.2, -7.95, -9.1, -1.35]

  const roomData = [
   { bounds: [-9.1, -7.95, 7.8, -1.35], lowerDoor: [2.81, -1.35], distinctUpperPartition: true, glazedUpper: true },
   { bounds: [7.8, -7.95, 14.2, -1.35], lowerDoor: [9.12, -1.35], distinctUpperPartition: true },
   { bounds: [14.2, -7.95, 27, -1.35], lowerDoor: [15.48, -1.35] },
   { bounds: [27, -7.95, 33.25, 7.1], lowerDoor: [27, 5.91] },
   { bounds: [20.45, 7.1, 33.25, 15.75], lowerDoor: [21.84, 7.1] },
   { bounds: [7.8, 7.1, 20.45, 15.75], lowerDoor: [10.34, 7.1], upperDoor: [19.46, 7.1], distinctUpperPartition: true },
   { bounds: [4.6, .8, 7.8, 7.35], lowerDoor: [6.46, .8] },
   { bounds: [-11.2, .8, 4.6, 7.35], lowerDoor: [.11, .8], distinctUpperPartition: true, glazedUpper: true }
  ]

  this.roomSpecs = roomData.map((spec, index) => new RoomSpec({ index, ...spec }))
 }

 get rooms() {
  return this.roomSpecs.map(r => r.bounds)
 }

 get doors() {
  return this.roomSpecs.map(r => r.lowerDoor)
 }

 get upstairsDoors() {
  return this.roomSpecs.map(r => r.upperDoor)
 }

 get outline() {
  return [...this.rooms, this.stair, this.lift, this.wc, this.notch, this.westVestibule]
 }

 room(index) {
  return this.roomSpecs[index]
 }

 isInStairShaft(x, z) {
  return z < -7.94 || (x > 23.75 && x < 27.05 && z < 5.12 && z > -1.42)
 }

 isInDoubleClassroom(x, z) {
  return x > 7.8 && x < 33.25 && z > 7.18 && z < 15.75
 }
}

export const floorPlan = new FloorPlan()
