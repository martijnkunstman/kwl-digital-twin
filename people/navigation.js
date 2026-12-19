import { NavigationGrid } from './NavigationGrid.js'
import { PedestrianAgent } from './PedestrianAgent.js'
import { PedestrianSimulation } from './PedestrianSimulation.js'

export { NavigationGrid, PedestrianAgent, PedestrianSimulation }

export function pedestrians(clear, fittings) {
 return new PedestrianSimulation(clear, fittings)
}
