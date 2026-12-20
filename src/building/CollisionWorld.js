import { FLOOR_HEIGHT, FLOOR_SPLIT_Y } from './FloorPlan.js'

export class CollisionWorld {
 constructor(staircases = []) {
  this.obstacles = []
  this.staircases = [...staircases]
  this.fittings = null
 }

 levelForY(y) {
  return y > FLOOR_SPLIT_Y ? 2 : 1
 }

 floorBaseY(floor) {
  return floor === 1 ? 0 : FLOOR_HEIGHT
 }

 addObstacle(minX, maxX, minZ, maxZ, level = 0) {
  this.obstacles.push([minX, maxX, minZ, maxZ, level])
 }

 addStaircase(staircase) {
  this.staircases.push(staircase)
 }

 setFittings(fittings) {
  this.fittings = fittings
 }

 getElevation(x, z, previousY = 0) {
  for (const staircase of this.staircases) {
   if (staircase.contains(x, z)) return staircase.getElevation(x, z, previousY)
  }
  return previousY > FLOOR_SPLIT_Y ? FLOOR_HEIGHT : 0
 }

 isClear(x, z, y = 0, radius = .21, planning = false) {
  if (this.fittings?.blocked(x, z, y, radius, planning)) return false
  for (const staircase of this.staircases) {
   if (staircase.isBlocked(x, z, y, radius)) return false
  }
  const next = this.getElevation(x, z, y)
  if (!Number.isFinite(next) || Math.abs(next - y) > .29) return false
  const level = this.levelForY(y)
  return !this.obstacles.some(([a, b, c, d, obsLevel]) =>
   (!obsLevel || obsLevel === level) &&
   x > a - radius && x < b + radius &&
   z > c - radius && z < d + radius
  )
 }
}
