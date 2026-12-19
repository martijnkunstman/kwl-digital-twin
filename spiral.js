import { spiralStaircase, SpiralStaircase } from './building/Staircase.js'

export { SpiralStaircase, spiralStaircase }

// West stair and its short bridge, centred on the round stair symbol.
export function spiralHeight(x, z, previous) {
 return spiralStaircase.getElevation(x, z, previous)
}

export function spiral(section) {
 spiralStaircase.build(section)
}
