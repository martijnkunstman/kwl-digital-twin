import { BuildingFittings } from './fittings/BuildingFittings.js'
import { Door, HingedDoor, SlidingDoor } from './fittings/Door.js'
import { InteractiveBarrier } from './fittings/InteractiveBarrier.js'

export { BuildingFittings, InteractiveBarrier, Door, HingedDoor, SlidingDoor }

export function hardware(lower, upper, material) {
 return new BuildingFittings(lower, upper, material)
}
