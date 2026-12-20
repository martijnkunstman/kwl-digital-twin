import { NavigationGrid } from './NavigationGrid.js'
import { PedestrianAgent } from './PedestrianAgent.js'

// Floor 2 only. Each itinerary begins in the hall; the last coordinate of
// each stop is the length of the break before resuming the circuit.
const DEFAULT_ROUTES = [
 { route: [[3.65, -.69, 0], [-8.75, -.4, 2], [2.875, -3.12, 4], [4.875, -.62, 1]], heading: -Math.PI / 2, pace: 1.19 },
 { route: [[-3.6, .12, 0], [9.125, -3.63, 3], [15.375, -3.875, 3], [.125, 2.4, 3], [-5, .08, 1.5]], heading: Math.PI / 2, pace: 1.33 },
 { route: [[14, -.65, 0], [10.75, -.5, 1.8], [19.5, 8.5, 2], [21.875, 8.5, 3], [15.5, -2.9, 5]], heading: -Math.PI / 2, pace: 1.08 }
]

export class PedestrianSimulation {
 constructor(clear, fittings = null, configs = DEFAULT_ROUTES) {
  this.clear = clear
  this.fittings = fittings
  this.grid = new NavigationGrid()
  this.grid.bake(clear)
  this.people = configs.map(cfg => new PedestrianAgent(cfg))
  this.split = false
 }

 update(dt, player) {
  const wall = this.fittings?.wall
  const closing = Boolean(wall && (wall.isBlockingPlanning ?? (wall.closed || wall.moving || wall.paused)))
  if (wall && this.split !== closing) {
   this.split = closing
   const inZone = wall.isInRebakeZone
    ? (x, z) => wall.isInRebakeZone(x, z)
    : (x, z) => Math.abs(x - 20.45) < 1 && z > 6.70
   this.grid.rebakeWhere(this.clear, inZone)
   for (const p of this.people) p.resetPath()
  }

  for (const agent of this.people) {
   const others = this.people.filter(o => o !== agent)
   if (player && player.base > 2.65) others.push(player)
   agent.step(dt, this.grid, others, this.clear, this.fittings, this.split)
  }
 }
}
