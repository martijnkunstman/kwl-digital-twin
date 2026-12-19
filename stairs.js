import { FLOOR_HEIGHT } from './building/FloorPlan.js'
import { mainStaircase, spiralStaircase, Staircase, MainStaircase } from './building/Staircase.js'

export { Staircase, MainStaircase, mainStaircase }
export const rise = FLOOR_HEIGHT

// The two flights share a half landing. y is the previous height at the player's feet.
export function elevation(x, z, y) {
 if (spiralStaircase.contains(x, z)) return spiralStaircase.getElevation(x, z, y)
 return mainStaircase.getElevation(x, z, y)
}

export function stairs(section) {
 mainStaircase.build(section)
}
