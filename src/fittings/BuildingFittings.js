import * as T from 'three'
import { floorPlan, FLOOR_SPLIT_Y } from '../building/FloorPlan.js'
import { HingedDoor, SlidingDoor } from './Door.js'
import { FoldingWall } from './FoldingWall.js'

const QUARTER_TURN = Math.PI / 2

export class BuildingFittings {
 constructor(lower, upper, materialFactory) {
  this.doors = []
  const paint = materialFactory(0xf6f5f0)
  const steel = materialFactory(0x9b9b99)
  const black = materialFactory(0x363738)
  steel.metalness = .53
  steel.roughness = .29
  const glass = new T.MeshStandardMaterial({
   color: 0xb5cbd0,
   roughness: .16,
   transparent: true,
   opacity: .18,
   depthWrite: false
  })
  const doorMaterials = { paint, steel, black, glass }

  const install = (door) => {
   door.mount(door.level === 2 ? upper : lower, doorMaterials)
   this.doors.push(door)
  }

  for (const level of [1, 2]) {
   for (const spec of floorPlan.roomSpecs) {
    const [x, z] = spec.doorPosition(level)
    install(new HingedDoor({ level, label: spec.code(level), x, z, yaw: spec.doorYaw() }))
   }
   install(new HingedDoor({ level, label: 'Trappenhuis', x: 23.8, z: -.47, yaw: -QUARTER_TURN, width: 1.18, glazed: true }))
   install(new SlidingDoor({ level, label: 'Lifthal', x: 9.295, z: .8, yaw: 0, width: 1.238 }))
  }
  install(new HingedDoor({ level: 2, label: 'W2.02 ↔ W2.03', x: 14.2, z: -4.05, yaw: -QUARTER_TURN }))

  this.wall = new FoldingWall(upper, materialFactory)
 }

 blocked(x, z, y, r, planning = false) {
  if (this.wall.isBlocked(x, z, y, r, planning)) return true
  for (const d of this.doors) {
   if (d.isBlocked(x, z, y, r, planning)) return true
  }
  return false
 }

 // Check the actual planned polyline so passing along the hall won't open doors.
 requestPassage(agent) {
  let wait = false
  for (const d of this.doors) {
   if (d.intersectsPath(agent)) {
    if (d.requestOpen(1.9)) wait = true
   }
  }
  return wait
 }

 findNearestDoor({ x, z, base }, yaw) {
  let selected = null
  let best = Infinity
  const level = base > FLOOR_SPLIT_Y ? 2 : 1
  for (const d of this.doors) {
   if (d.level !== level) continue
   const dx = d.x - x
   const dz = d.z - z
   const r = Math.hypot(dx, dz)
   const facing = (-dx * Math.sin(yaw) - dz * Math.cos(yaw)) / (r + .0001)
   if (r > 2.05 || (r > 1.02 && facing < .34)) continue
   const score = r - .85 * facing
   if (score < best) {
    best = score
    selected = d
   }
  }
  return selected
 }

 update(dt, player, npcs) {
  const top = player.base > FLOOR_SPLIT_Y ? [...npcs, player] : npcs
  this.wall.update(dt, top)
  for (const d of this.doors) {
   const nearby = d.level === 2 ? top : player.base <= FLOOR_SPLIT_Y ? [player] : []
   d.update(dt, nearby, player)
  }
 }
}
