import { kitchen } from '../rooms/KitchenBuilder.js'
import { smallOffice } from '../rooms/SmallOfficeBuilder.js'
import { lounge } from '../rooms/LoungeBuilder.js'
import { classrooms } from '../rooms/ClassroomBuilder.js'
import { staffRoom } from '../rooms/StaffRoomBuilder.js'

export class SecondFloorBuilder {
 constructor(sectionFactory) {
  this.sectionFactory = sectionFactory
  this.furnitureGroups = []
 }

 _upper(x = 0, z = 0, yaw = 0) {
  const api = this.sectionFactory(x, z, yaw, 2)
  this.furnitureGroups.push(api.group)
  return api
 }

 // Window piers interrupt the burgundy mullions. A classroom clock is mounted
 // high on the aisle side, as in the staff office and teaching rooms.
 _buildPiers() {
  const base = this._upper()
  const { T, mat, materials } = base
  const clock = mat(0xffffff)
  clock.map = materials.canvasTexture(256, 256, g => {
   g.translate(128, 128)
   g.fillStyle = '#141417'
   g.fillRect(-128, -128, 256, 256)
   g.fillStyle = '#ffffff'
   for (let i = 0; i < 60; i++) {
    g.fillRect(-1, 103, 2, i % 5 ? 7 : 16)
    g.rotate(Math.PI / 30)
   }
   g.font = 'bold 21px Arial'
   g.textAlign = 'center'
   for (let i = 1; i <= 12; i++) g.fillText(i, 87 * Math.sin(i * Math.PI / 6), 7 - 87 * Math.cos(i * Math.PI / 6))
   g.rotate(1.13); g.fillRect(-3, -74, 6, 79)
   g.rotate(-2.01); g.fillRect(-4, -56, 8, 63)
  }, { anisotropy: 0 })

  const pierPositions = [
   [-.65, -7.55, 0],
   [18.47, -7.55, 0],
   [32.85, -.44, -Math.PI / 2],
   [14.12, 15.35, Math.PI],
   [26.85, 15.35, Math.PI]
  ]
  for (const [x, z, a] of pierPositions) {
   const pier = this._upper(x, z, a)
   pier.box(0, 1.425, -.15, .42, 2.85, .56, 0xf0eee7)
   pier.block(0, -.15, .42, .56)
   pier.box(0, .05, .135, .43, .1, .015, 0x93928f)
   const rim = pier.cylinder(0, 2.17, .155, .151, .049, pier.mat(0x171719), .151, 36)
   rim.rotation.x = Math.PI / 2
   pier.mesh(new T.CircleGeometry(.144, 36), clock, 0, 2.17, .181)
  }
 }

 // Bake soft occlusion from tabletops, chair seats and feet onto one transparent
 // plane. A wider blur for the upper surfaces keeps the contact points sharp.
 _buildFloorShadows() {
  const target = this.sectionFactory(0, 0, 0, 2)
  const { T, group } = target
  const mask = document.createElement('canvas')
  const result = document.createElement('canvas')
  const scale = 48
  mask.width = result.width = 46 * scale
  mask.height = result.height = 25 * scale
  const ctx = mask.getContext('2d')
  const out = result.getContext('2d')
  const bounds = new T.Box3()
  const layers = [[], [], []]

  for (const root of this.furnitureGroups) {
   root.updateMatrixWorld(true)
   root.traverse(o => {
    if (!o.isMesh || o.material.transparent) return
    bounds.setFromObject(o)
    const { min: a, max: b } = bounds, w = b.x - a.x, d = b.z - a.z
    if (w > 5 || d > 5) return
    const layer = a.y < .057 ? 0 : a.y > .32 && a.y < .52 ? 1 : a.y > .64 && a.y < .79 ? 2 : -1
    if (layer < 0 || (layer > 0 && w * d < .098)) return
    const border = layer === 0 ? .025 : 0
    layers[layer].push([(a.x + 12 - border) * scale, (a.z + 8 - border) * scale, (w + 2 * border) * scale, (d + 2 * border) * scale])
   })
  }
  for (const [i, blur, opacity] of [[0, 2, .56], [0, 9, .29], [1, 8, .35], [2, 15, .31]]) {
   ctx.clearRect(0, 0, mask.width, mask.height)
   for (const rect of layers[i]) ctx.fillRect(...rect)
   out.filter = 'blur(' + blur + 'px)'
   out.globalAlpha = opacity
   out.drawImage(mask, 0, 0)
  }

  const map = new T.CanvasTexture(result)
  map.anisotropy = 4
  const plane = new T.Mesh(new T.PlaneGeometry(46, 25), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
  plane.position.set(11, .002, 4.5)
  plane.rotation.x = -Math.PI / 2
  plane.renderOrder = -1
  group.add(plane)
 }

 build() {
  const upper = (x = 0, z = 0, a = 0) => this._upper(x, z, a)
  kitchen(upper)
  smallOffice(upper())
  lounge(upper(19.305, 3.94, Math.PI))
  staffRoom(upper)
  classrooms(upper)
  this._buildPiers()
  this._buildFloorShadows()
 }
}

export function secondFloor(section) {
 new SecondFloorBuilder(section).build()
}
