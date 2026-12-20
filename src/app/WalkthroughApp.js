import * as T from 'three'
import { floorPlan, FLOOR_HEIGHT } from '../building/FloorPlan.js'
import { CollisionWorld } from '../building/CollisionWorld.js'
import { mainStaircase, spiralStaircase } from '../building/Staircase.js'
import { MaterialLibrary } from '../core/MaterialLibrary.js'
import { SectionBuilder } from '../core/SectionBuilder.js'
import { BuildingFittings } from '../fittings/BuildingFittings.js'
import { InteractionHUD } from '../ui/InteractionHUD.js'
import { FloorPlanOverlay } from '../ui/FloorPlanOverlay.js'
import { ChestCameraRig } from './ChestCameraRig.js'
import { PlayerController } from './PlayerController.js'
import { MeshBatcher } from './MeshBatcher.js'
import { PortalCuller } from './PortalCuller.js'
import { RadianceBaker } from './RadianceBaker.js'
import { PostProcessDisplay } from './PostProcessDisplay.js'
import { wing } from '../building/WingBuilder.js'
import { lettering } from '../props/plaques.js'
import { ClockManager } from '../props/WallClock.js'
import { partition } from '../building/DoorPartitionBuilder.js'
import { secondFloor } from '../building/SecondFloorBuilder.js'
import { furnish } from '../rooms/RoomFurnisher.js'
import { garden } from '../building/ExteriorGarden.js'

const WALL_WHITE = 0xe7e5df
const WINDOW_FRAME = 0x57232a

export class WalkthroughApp {
 constructor() {
  this.scene = new T.Scene()
  this.scene.background = new T.Color(3.2, 4.6, 6)
  this.camera = new T.PerspectiveCamera(68, 1, .045, 100)
  this.renderer = new T.WebGLRenderer({ powerPreference: 'high-performance' })
  document.body.append(this.renderer.domElement)

  this.materials = new MaterialLibrary()
  this.collisions = new CollisionWorld([spiralStaircase, mainStaircase])
  this.batcher = new MeshBatcher(this.scene, floorPlan)
  this.baker = new RadianceBaker()

  this.crowd = null
  this.lastFrameMs = 0
  this.rafId = null

  this._buildScene()
  this._initSubsystems()
 }

 section(x = 0, z = 0, yaw = 0, level = 0) {
  return new SectionBuilder(this.scene, this.materials, this.collisions, { x, z, yaw, level })
 }

 _buildWindows(api, w, z) {
  const { box, block } = api
  box(0, .41, z, w, .82, .22, WALL_WHITE)
  box(0, 2.77, z, w, .16, .22, WALL_WHITE)
  box(0, .83, z + .065, w, .05, .35, 0xf6f5ef)
  for (const y of [.88, 2.23, 2.66]) box(0, y, z, w, .062, .12, WINDOW_FRAME)
  const n = Math.round(w / 1.45)
  for (let i = 0; i <= n; i++) box((i / n - .5) * w, 1.76, z, .081, 1.85, .15, WINDOW_FRAME)
  for (let i = 0; i < n; i++) {
   const h = .49 + .045 * Math.sin(i * 2 + w)
   box(((i + .5) / n - .5) * w, 2.69 - h / 2, z + .09, w / n - .07, h, .016, 0xe0dace)
   box(((i + .5) / n - .5) * w, 2.69 - h, z + .09, w / n - .07, .023, .024, 0x948e87)
  }
  for (let i = -1; i <= 1; i++) {
   const x = i * w * .31
   box(x, .405, z + .187, w * .24, .525, .13, WALL_WHITE)
   for (let j = 0; j < w * 3; j++) box(x + j * .08 - w * .12, .405, z + .26, .045, .49, .024, 0xd7d5ce)
  }
  block(0, z, w, .54)
 }

 _buildWall(api, x, z, w, d) {
  api.box(x, 1.425, z, w, 2.85, d, WALL_WHITE)
  api.box(x, .055, z, w + .02, .11, d + .02, 0x99978f)
  api.block(x, z, w, d)
 }

 _buildHallSignage(hall) {
  // Posted building plan, in a shallow aluminium display frame.
  const planMaterial = this.materials.standard(0xffffff)
  planMaterial.map = this.materials.loader.load('./assets/images/Plattegrond VDL KWL3.jpg')
  planMaterial.map.colorSpace = T.SRGBColorSpace
  planMaterial.map.anisotropy = 8
  this.planTexture = planMaterial.map
  this.planMaterial = planMaterial

  hall.box(6.65, 1.49, -1.259, .74, .47, .035, 0x939597)
  hall.box(6.65, 1.49, -1.237, .713, .443, .01, planMaterial)

  for (const x of [-7, 16]) {
   const map = this.materials.canvasTexture(360, 144, ctx => {
    ctx.fillStyle = '#00835f'
    ctx.fillRect(0, 0, 360, 144)
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 114px Arial'
    ctx.fillText('↑', 22, 106)
    ctx.font = 'bold 46px Arial'
    ctx.fillText('UIT', 207, 89)
   }, { anisotropy: 0 })
   hall.box(x, 2.59, 0, .065, .247, .594, 0x423e3e)
   hall.box(x, 2.77, 0, .039, .18, .05, WINDOW_FRAME)
   const signMat = new T.MeshBasicMaterial({ map, color: new T.Color(3, 3, 3) })
   for (const s of [-1, 1]) {
    hall.box(x + s * .034, 2.59, 0, .56, .22, .005, signMat).rotation.y = s * Math.PI / 2
   }
  }
 }

 _buildExterior() {
  const outside = this.section(0, 0)
  for (const side of [-1, 1]) {
   const z = side * 26
   outside.box(9, -3, z, 68, 16, 5, 0xb6876b)
   for (let y = -7; y < 5; y += 3.4) {
    for (let x = -22; x < 42; x += 2.6) {
     outside.box(x, y, z - side * 2.51, 2.25, 2.1, .12, 0xe5dfcf)
     outside.box(x, y, z - side * 2.6, 2.08, 1.95, .1, 0x718391)
     outside.box(x, y, z - side * 2.67, .07, 2, .08, WALL_WHITE)
    }
   }
  }
  outside.box(10, -7, 0, 100, .1, 90, 0x858966)

  for (const m of new Set(outside.group.children.map(o => o.material))) {
   if (m.isMeshStandardMaterial) {
    m.emissive.copy(m.color).multiplyScalar(2.4).add(new T.Color(.22, .31, .48))
   }
  }
  outside.group.updateMatrixWorld(true)
  this.batcher.batchGroup(outside.group)
  garden(outside.group)
 }

 _buildScene() {
  const sectionFactory = (x, z, a, level) => this.section(x, z, a, level)
  const tile = this.materials.createSurfacePlacer('#e0ded7', 2.4, .064, .82, true)
  const vinyl = this.materials.createSurfacePlacer('#656364', 2, .23, .38)
  const carpet = this.materials.createSurfacePlacer('#a49f97', 2, .235, .39)
  const wall = (api, x, z, w, d) => this._buildWall(api, x, z, w, d)
  const windows = (api, w, z) => this._buildWindows(api, w, z)

  const hall = this.section(0, 0)
  secondFloor(sectionFactory)
  wing({ hall, section: sectionFactory, wall, tile, vinyl, carpet, windows, furnish, partition })
  this._buildHallSignage(hall)

  const shaft = this.section(50.8, 3.6, Math.PI)
  mainStaircase.build(shaft)
  const escapeStair = this.section(0, 0)
  spiralStaircase.build(escapeStair)

  const sun = new T.DirectionalLight(0xffebce, 11)
  sun.target.position.set(8, 2, 3)
  sun.position.set(-18, 16, -3.5)
  this.scene.add(sun, sun.target)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 23, bottom: -23, near: .1, far: 65 })
  sun.shadow.mapSize.set(4096, 4096)
  sun.shadow.normalBias = .012
  sun.shadow.bias = -.00015
  sun.shadow.radius = 2
  this.renderer.shadowMap.enabled = true
  this.renderer.shadowMap.type = T.PCFShadowMap
  this.renderer.shadowMap.autoUpdate = false
  this.renderer.shadowMap.needsUpdate = true

  this.scene.updateMatrixWorld(true)
  const giMode = new URLSearchParams(location.search).get('gi') || 'auto'
  const { onBeforeCompile: applyBakedLighting, ready: giReady, backend: giBackend } = this.baker.bake(
   this.scene,
   sun,
   this.renderer,
   { mode: giMode }
  )
  this.giReady = giReady
  this.giBackend = giBackend

  for (const g of [...this.scene.children]) {
   if (g.isGroup && g !== shaft.group && g !== escapeStair.group) this.batcher.batchGroup(g)
  }

  this.lower = new T.Group()
  for (const child of [...this.scene.children]) {
   if (child !== shaft.group && child !== escapeStair.group && (child.isGroup || child.isMesh)) {
    this.lower.add(child)
   }
  }
  this.upper = this.lower.clone()
  this.upper.position.y = FLOOR_HEIGHT

  // Same structural bays on both levels. Keep room signs specific to each floor.
  this.upper.traverse(o => {
   if (o.material?.name.startsWith('W1.')) {
    const m = lettering(T, o.material.name.replace('W1.', 'W2.'))
    m.onBeforeCompile = o.material.onBeforeCompile
    o.material = m
   }
  })

  for (const r of this.batcher.rooms) {
   r.upper = r.parts.map(p => this.upper.children[this.lower.children.indexOf(p)])
  }
  for (const [root, other] of [[this.lower, 2], [this.upper, 1]]) {
   for (const child of [...root.children]) {
    if (child.userData.level === other) child.removeFromParent()
   }
  }
  this.scene.add(this.lower, this.upper)
  this.clocks = new ClockManager()
  this.clocks.bind([this.lower, this.upper])

  this.fittings = new BuildingFittings(this.lower, this.upper, color => {
   const m = this.materials.standard(color)
   m.onBeforeCompile = applyBakedLighting
   return m
  })
  this.collisions.setFittings(this.fittings)

  this.batcher.batchGroup(shaft.group)
  this.batcher.batchGroup(escapeStair.group)
  this.materials.clearCache()

  this._buildExterior()
  this.scene.add(new T.HemisphereLight(0xfffaff, 0xf3e7d8, .84))
 }

 _initSubsystems() {
  this.hint = document.querySelector('#hint')
  this.mapOverlay = new FloorPlanOverlay(this.planTexture)
  this.hud = new InteractionHUD(this.fittings, this.renderer.domElement)
  this.cameraRig = new ChestCameraRig(this.camera)
  this.display = new PostProcessDisplay(this.renderer, this.scene, this.camera)
  this.culler = new PortalCuller({
   floorPlan,
   rooms: this.batcher.rooms,
   lower: this.lower,
   upper: this.upper
  })
  this.player = new PlayerController({
   collisions: this.collisions,
   canvas: this.renderer.domElement,
   hintElement: this.hint
  })

  const instructions = document.body.classList.contains('touch')
   ? 'Joystick om te lopen'
   : 'Klik om rond te kijken · WASD lopen · E deur · F vouwwand · M kaart · Esc muis vrij'
  this.hint.textContent = 'Personages laden…'

  const clearFn = (x, z, y, r, planning) => this.clear(x, z, y, r, planning)
  this.peopleReady = import('../people/PedestrianCrowd.js')
   .then(({ PedestrianCrowd }) => PedestrianCrowd.load(this.renderer, this.upper, clearFn, this.fittings))
   .then(crowd => {
    this.crowd = crowd
    this.hint.textContent = instructions
    return crowd
   })
  this.peopleReady.catch(error => {
   console.error('Pedestrian loading failed', error)
   this.hint.style.opacity = 1
   this.hint.textContent = 'Personages laden mislukt · Ververs om opnieuw te proberen'
  })
 }

 clear(x, z, y = 0, r = .21, planning = false) {
  return this.collisions.isClear(x, z, y, r, planning)
 }

 position() {
  return this.player.position()
 }

 advance(dx, dz) {
  this.player.advance(dx, dz)
 }

 // Named photo-study positions can be visited without rebuilding the light volume.
 viewpoint(x, z, yaw, pitch = -.085, floor = 2) {
  this.player.teleport(x, z, yaw, pitch, floor)
 }

 start() {
  const tick = ms => {
   this._frame(ms)
   this.rafId = requestAnimationFrame(tick)
  }
  this.rafId = requestAnimationFrame(tick)
 }

 _frame(ms) {
  const dt = Math.min(.05, (ms - this.lastFrameMs) / 1000)
  this.lastFrameMs = ms

  const p = this.player
  p.update(dt)
  this.cameraRig.update(dt, ms * .001, p.x, p.z, p.vx, p.vz, p.yaw, p.pitch, p.base)

  if (!this.renderer.shadowMap.needsUpdate) {
   this.culler.update(this.camera, p.x, p.z, p.base)
  }

  const state = p.position()
  this.clocks.update()
  this.fittings.update(dt, state, this.crowd?.people ?? [])
  this.crowd?.update(dt, state)
  this.hud.update(state, p.yaw)
  this.display.render(dt, p.base)
  this.mapOverlay.update(p.x, p.z, p.base, p.yaw)
 }

 dispose() {
  if (this.rafId !== null) cancelAnimationFrame(this.rafId)
  this.baker.dispose()
  this.player.dispose()
  this.hud.dispose()
  this.mapOverlay.dispose()
  this.display.dispose()
  this.renderer.dispose()
 }
}
