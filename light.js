import { RadianceBaker } from './app/RadianceBaker.js'

export { RadianceBaker }

export function bake(scene, sun) {
 return new RadianceBaker().bake(scene, sun)
}
