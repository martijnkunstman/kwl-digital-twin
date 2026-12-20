import * as T from 'three'
import { FLOOR_HEIGHT, FLOOR_SPLIT_Y } from './FloorPlan.js'
import { SeededRandom } from '../core/SeededRandom.js'

export class Staircase {
 contains(_x, _z) {
  return false
 }

 getElevation(_x, _z, previousY) {
  return previousY > FLOOR_SPLIT_Y ? FLOOR_HEIGHT : 0
 }

 isBlocked(_x, _z, _y, _radius) {
  return false
 }

 build(_section) {
  throw new Error('Subclasses must implement build(section)')
 }
}

export class MainStaircase extends Staircase {
 contains(x, z) {
  return x >= 23.8 && x <= 27 && z >= -1.35 && z <= 4.95
 }

 getElevation(x, z, previousY) {
  if (!this.contains(x, z)) return previousY > FLOOR_SPLIT_Y ? FLOOR_HEIGHT : 0
  const lx = 50.8 - x
  const lz = 3.6 - z
  if (lz >= 3.2) return previousY > FLOOR_SPLIT_Y ? FLOOR_HEIGHT : 0
  const progress = T.MathUtils.clamp((lz - .2) / 3, 0, 1)
  return FLOOR_SPLIT_Y + (lx < 25.4 ? -1 : 1) * FLOOR_SPLIT_Y * progress
 }

 isBlocked(x, z, y) {
  return x > 23.58 && x < 27.22 && Math.abs(z - .39) < .27 && (y > FLOOR_SPLIT_Y ? x > 25.21 : x < 25.59)
 }

 build(section) {
  const { box, block, group, mat } = section
  const white = 0xd4cfc5
  const enamel = mat(0xe4e1d9, .34)
  const black = mat(0x202126, .18)
  const metal = mat(0x797977, .24)

  const pipe = (points, r, m) => {
   const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
   const mesh = new T.Mesh(new T.TubeGeometry(path, points.length === 2 ? 1 : points.length * 5, r, 12), m)
   group.add(mesh)
   if (m === black) {
    for (const end of [points[0], points.at(-1)]) {
     const cap = new T.Mesh(new T.SphereGeometry(r, 12, 8), m)
     cap.position.set(...end)
     group.add(cap)
    }
   }
  }

  const dim = 1024
  const c = document.createElement('canvas')
  c.width = c.height = dim
  const ctx = c.getContext('2d')
  const img = ctx.createImageData(dim, dim)
  const data = img.data
  for (let p = 0; p < data.length; p += 4) {
   data[p] = 0x72; data[p + 1] = 0x6b; data[p + 2] = 0x61; data[p + 3] = 255
  }
  const rng = new SeededRandom(45)
  const palette = [
   [0xa6, 0x9b, 0x8a], [0x45, 0x3f, 0x3a], [0xbc, 0xb7, 0xb0], [0xd3, 0xc9, 0xb8],
   [0x3a, 0x38, 0x35], [0x68, 0x64, 0x5c], [0x8d, 0x88, 0x7f]
  ]
  for (let i = 0; i < 175000; i++) {
   const cx = (rng.next() * dim) | 0
   const cy = (rng.next() * dim) | 0
   const r = .4 + rng.next() ** 3 * 3.1
   const half = Math.max(0, Math.round(r))
   const [cr, cg, cb] = palette[i % 7]
   const r2 = r * r
   for (let dy = -half; dy <= half; dy++) {
    const py = cy + dy
    if (py < 0 || py >= dim) continue
    const row = py * dim
    for (let dx = -half; dx <= half; dx++) {
     if (dx * dx + dy * dy > r2) continue
     const px = cx + dx
     if (px < 0 || px >= dim) continue
     const p = (row + px) * 4
     data[p] = cr; data[p + 1] = cg; data[p + 2] = cb
    }
   }
  }
  ctx.putImageData(img, 0, 0)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  const granite = mat(0xffffff, .48)
  granite.map = granite.bumpMap = map
  granite.bumpScale = .0006

  const slab = (x, y, z, w, h, d) => {
   const mesh = box(x, y, z, w, h, d, granite)
   const g = mesh.geometry = mesh.geometry.clone()
   const uv = g.attributes.uv
   for (let i = 0; i < uv.count; i++) {
    const face = i >> 2
    uv.setXY(i, uv.getX(i) * (face < 2 ? d : w) / 1.45 + x, uv.getY(i) * (face === 2 || face === 3 ? d : h) / 1.45 + z)
   }
  }

  box(23.8, 3.025, 1.8, .14, 6.05, 6.3, white)
  block(23.8, 1.8, .14, 6.3)
  // In the turned local frame the corridor is on the x=27 side.
  box(27, 3.025, 1.02, .14, 6.05, 4.74, white); block(27, 1.02, .14, 4.74)
  box(27, 3.025, 4.851, .14, 6.05, .198, white); block(27, 4.851, .14, .198)
  block(25.4, 4.95, 3.2, .15)
  box(25.4, 3.025, -1.311, 3.2, 6.05, .178, white); block(25.4, -1.35, 3.2, .14)
  box(25.4, 6.1, 1.8, 3.2, .1, 6.3, white)
  slab(25.4, 1.48, -.575, 3.2, .24, 1.55)
  slab(25.4, 1.653, -1.205, 3.1, .106, .036)
  for (const x of [23.878, 26.922]) slab(x, 1.653, -.5, .025, .106, 1.4)
  // Curved handrail return at the newel, inset grit channels and worn edges.
  pipe([[25.319, 2.52, -.12], [25.35, 2.52, -.177], [25.45, 2.52, -.177], [25.481, 2.52, -.12]], .037, black)
  block(25.4, 1.71, .14, 3.18)
  pipe([[25.4, 1.32, .16], [25.4, 6.04, .16]], .064, enamel)

  const light = new T.MeshBasicMaterial({ color: new T.Color(14, 15, 16) })
  const sconce = (x, y, z, angle) => {
   const face = new T.Mesh(new T.SphereGeometry(.182, 32, 16), light)
   face.scale.z = .38
   face.rotation.y = angle
   face.position.set(x, y, z)
   group.add(face)
  }
  sconce(25.4, 3.62, -1.199, 0)

  for (let level = 0; level < 2; level++) {
   const side = level ? 1 : -1
   const Y = level * FLOOR_HEIGHT
   const X = 25.4 + side * .79
   slab(25.4, Y - .11, 4.075, 3.2, .22, 1.75)
   slab(25.4 - side * .8, Y + .056, 4.867, 1.56, .112, .035)
   slab(23.878, Y + .056, 4.05, .025, .112, 1.7)
   pipe([[25.4 + side * .081, Y + .99, 3.29], [25.4, Y + .99, 3.21], [25.4 - side * .164, Y + .97, 3.21]], .037, black)
   for (let j = 0; j < 10; j++) {
    const h = level ? 1.6 + .16 * (j + 1) : 1.6 - .16 * j
    const z = .35 + .3 * j
    slab(X, h - .145, z, 1.56, .29, .30)
    slab(25.4 + side * 1.516, h + .052, z, .031, .104, .3)
    slab(X, h - .021, z - .147 * side, 1.56, .042, .044)
    for (let k = 0; k < 3; k++) box(X, h + .002, z - side * (.12 - .015 * k), 1.45, .004, .008, 0x353330)
    if (j % 2 === 0) pipe([[25.4 + side * .081, h - .028, z], [25.4 + side * .081, h + .917, z]], .02, enamel)
   }
   for (const x of [25.4 + .081 * side, 25.4 + 1.414 * side]) {
    const height = z => 2.58 + 1.6 * side * (z - .2) / 3
    pipe([[x, 2.52, -.12], [x, 2.58, .12], [x, height(.31), .31], [x, height(3.12), 3.12], [x, Y + 1, 3.32], [x, Y + 1, 3.53], [x, Y + .91, 3.6]], .037, black)
    for (let j = 0; j < 4; j++) {
     const z = .44 + .86 * j
     if (Math.abs(x - 25.4) > 1) pipe([[x, height(z), z], [x, height(z) - .085, z], [x + .123 * side, height(z) - .1, z]], .014, metal)
    }
   }
   for (const h of [.33, .63]) pipe([[25.4 + .081 * side, 1.6 + h, .2], [25.4 + .081 * side, Y + h, 3.2]], .019, enamel)
   // Guard the opening beside the landing.
   for (let i = 0; i <= 10; i++) pipe([[25.4 - side * (.03 + i * .148), Y, 3.21], [25.4 - side * (.03 + i * .148), Y + .97, 3.21]], .018, enamel)
   pipe([[25.4, Y + .97, 3.21], [25.4 - side * 1.52, Y + .97, 3.21]], .036, black)
   const blank = 24.63
   box(25.4, Y + 1.5, 4.95, 3.2, 3.01, .15, white)
   box(27, Y + 2.67, 4.07, .14, .89, 1.36, white)
   for (const dir of [-1, 1]) box(27, Y + 1.12, 4.07 + dir * .64, .19, 2.24, .088, enamel)
   box(27, Y + 2.195, 4.07, .19, .092, 1.32, enamel)
   const canvas = document.createElement('canvas')
   canvas.width = canvas.height = 512
   const p = canvas.getContext('2d')
   p.fillStyle = '#6b6964'
   p.font = 'bold 442px Arial'
   p.textAlign = 'center'
   p.fillText(String(level + 1), 256, 411)
   const num = new T.Mesh(new T.PlaneGeometry(1.16, 1.16), new T.MeshStandardMaterial({ map: new T.CanvasTexture(canvas), alphaTest: .4 }))
   num.rotation.y = Math.PI
   num.position.set(blank, Y + 1.43, 4.868)
   group.add(num)
   sconce(blank, Y + 2.21, 4.857, 0)
  }
  box(25.4, 3.08, 4.95, 3.2, .25, .16, white)
 }
}

export class SpiralStaircase extends Staircase {
 constructor() {
  super()
  this.cx = -11.2
  this.cz = -11.52
  this.entry = .69
  this.turn = 2 * Math.PI - 2 * this.entry
  this.steps = 19
 }

 contains(_x, z) {
  return z < -7.95
 }

 getElevation(x, z, previousY) {
  if (!this.contains(x, z)) return previousY > FLOOR_SPLIT_Y ? FLOOR_HEIGHT : 0
  const dx = x - this.cx
  const dz = z - this.cz
  const r = Math.hypot(dx, dz)
  const a = Math.atan2(dx, dz)
  if (Math.abs(a) <= this.entry || dz > 1.33) {
   if (Math.abs(dx) > 1.02 || dz < .57) return NaN
   return previousY > FLOOR_SPLIT_Y ? FLOOR_HEIGHT : 0
  }
  if (r < .56 || r > 1.37) return NaN
  const theta = a < 0 ? a + 2 * Math.PI : a
  return FLOOR_HEIGHT * T.MathUtils.clamp((theta - this.entry) / this.turn, 0, 1)
 }

 build(section) {
  const { group, box, mat } = section
  const { cx, cz, entry, turn, steps } = this
  const steel = mat(0x697077, .41)
  const rail = mat(0x3c4145, .29)
  const zinc = mat(0xa6a7a5, .52)

  const add = (g, m, x, y, z) => {
   const o = new T.Mesh(g, m)
   o.position.set(x, y, z)
   group.add(o)
   return o
  }
  const rod = (a, b, r, m) => {
   const d = b.clone().sub(a)
   const center = a.clone().lerp(b, .5)
   const mesh = add(new T.CylinderGeometry(r, r, d.length(), 10), m, center.x, center.y, center.z)
   mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())
  }
  const at = (t, r, y) => new T.Vector3(cx + Math.sin(t) * r, y, cz + Math.cos(t) * r)
  const wedge = (a, b, h) => {
   const shape = new T.Shape()
   for (const [t, r] of [[a, .14], [a, 1.58], [b, 1.58], [b, .14]]) {
    shape.lineTo(Math.sin(t) * r, -Math.cos(t) * r)
   }
   shape.closePath()
   add(new T.ExtrudeGeometry(shape, { depth: .082, bevelEnabled: false }), zinc, cx, h - .082, cz).rotation.x = -Math.PI / 2
  }

  add(new T.CylinderGeometry(.156, .156, 9.3, 36), steel, cx, 1.05, cz)
  for (let i = 0; i < steps; i++) {
   const a = entry + turn * i / steps
   const b = entry + turn * (i + 1) / steps
   const y = (i + 1) * FLOOR_HEIGHT / steps
   wedge(a, b, y)
   for (const r of [.36, 1.56]) {
    const start = at(a, r, i * FLOOR_HEIGHT / steps + 1.02)
    const end = at(b, r, y + 1.02)
    rod(at(a, r, y - .04), start, .019, steel)
    rod(start, end, .035, rail)
    if (r > 1) rod(at((a + b) / 2, r, y), at((a + b) / 2, r, y + .95), .015, steel)
   }
  }
  for (const floor of [0, FLOOR_HEIGHT]) {
   box(cx, floor - .062, -9.19, 2.4, .124, 2.48, steel)
   for (let i = 0; i < 6; i++) wedge(-entry + i * entry / 3, -entry + (i + 1) * entry / 3, floor)
   // Close the unused edge at each storey.
   const closed = floor === 0 ? -entry : entry
   for (let j = 0; j <= 7; j++) {
    const t = closed * j / 7
    rod(at(t, .37 + j * .17, floor), at(t, .37 + j * .17, floor + 1), .019, steel)
    if (j > 0) rod(at(closed * (j - 1) / 7, .37 + (j - 1) * .17, floor + 1), at(t, .37 + j * .17, floor + 1), .033, rail)
   }
   for (const side of [-1, 1]) {
    const X = cx + 1.18 * side
    box(X, floor + 1, -9.18, .06, .06, 2.46, rail)
    for (let j = 0; j <= 14; j++) box(X, floor + .5, -7.99 - j * .17, .023, 1, .023, steel)
    rod(new T.Vector3(X, floor + 1, -10.37), at(side * entry, 1.56, floor + 1), .036, rail)
   }
  }
 }
}

export const mainStaircase = new MainStaircase()
export const spiralStaircase = new SpiralStaircase()
