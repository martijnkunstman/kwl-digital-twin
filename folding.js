import { FoldingWall } from './fittings/FoldingWall.js'

export { FoldingWall }

export function foldingWall(upper, material) {
 return new FoldingWall(upper, material)
}
