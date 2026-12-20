import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { PedestrianSimulation } from './PedestrianSimulation.js'
import { PedestrianAvatar } from './PedestrianAvatar.js'

export { PedestrianAvatar, PedestrianSimulation }

const WARDROBE = [[.18, .39, .45], [.86, .31, .15], [.29, .25, .51]]
const SCALES = [1, .94, 1.037]
const WIDTH_RATIOS = [1, .96, 1.05]

function createShadowTexture() {
 const canvas = document.createElement('canvas')
 canvas.width = canvas.height = 128
 const ctx = canvas.getContext('2d')
 const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
 g.addColorStop(0, 'rgba(15,9,6,.63)')
 g.addColorStop(.4, 'rgba(15,9,6,.28)')
 g.addColorStop(1, 'rgba(15,9,6,0)')
 ctx.fillStyle = g
 ctx.fillRect(0, 0, 128, 128)
 return new T.CanvasTexture(canvas)
}

export class PedestrianCrowd {
 constructor(simulation, avatars) {
  this.simulation = simulation
  this.avatars = avatars
 }

 get people() {
  return this.simulation.people
 }

 update(dt, player) {
  this.simulation.update(dt, player)
  for (const avatar of this.avatars) avatar.sync(dt)
 }

 static async load(renderer, upper, clear, fittings) {
  const decoder = new KTX2Loader()
   .setTranscoderPath('./assets/vendor/three/examples/jsm/libs/basis/')
   .detectSupport(renderer)
  const loader = new GLTFLoader()
   .setMeshoptDecoder(MeshoptDecoder)
   .setKTX2Loader(decoder)
  const gltf = await loader.loadAsync('./assets/models/walker.glb')
  decoder.dispose()

  const simulation = new PedestrianSimulation(clear, fittings)
  const shadowTexture = createShadowTexture()
  const avatars = simulation.people.map((agent, i) => new PedestrianAvatar({
   agent,
   gltf,
   parent: upper,
   shadowTexture,
   wardrobeColor: WARDROBE[i],
   scale: SCALES[i],
   widthRatio: WIDTH_RATIOS[i],
   idleClipName: i === 1 ? 'idle' : 'look_around',
   phaseOffset: i
  }))

  return new PedestrianCrowd(simulation, avatars)
 }
}

export async function walkers(renderer, upper, clear, fittings) {
 const crowd = await PedestrianCrowd.load(renderer, upper, clear, fittings)
 const step = (dt, player) => crowd.update(dt, player)
 step.people = crowd.people
 step.crowd = crowd
 return step
}
