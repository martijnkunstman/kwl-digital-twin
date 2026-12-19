import * as T from 'three'
import { SeededRandom } from '../core/SeededRandom.js'

const TAU = Math.PI * 2

// Branches share a single indexed bark mesh. Each shoot supports two crossed
// leaf sprays, keeping even the fine twigs visible at the edge of the canopy.
export class ExteriorGarden {
 constructor(group) {
  this.group = group
  this.rng = new SeededRandom(476)
  this.light = new T.Vector3(-1, .54, -.25).normalize()
  this.pos = []
  this.uv = []
  this.col = []
  this.indices = []
  this.shoots = []
 }

 _texture(size, paint) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  paint(c.getContext('2d'))
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  return t
 }

 _createBarkTexture() {
  const rand = () => this.rng.next()
  return this._texture(512, c => {
   c.fillStyle = '#766550'
   c.fillRect(0, 0, 512, 512)
   for (let i = 0; i < 6200; i++) {
    const x = rand() * 512, y = rand() * 512, h = 6 + rand() * 83
    c.lineWidth = .6 + rand() ** 3 * 6
    c.strokeStyle = rand() < .52 ? 'rgba(26,21,21,.29)' : 'rgba(221,213,183,.2)'
    for (const offset of [0, -512]) {
     c.beginPath()
     c.moveTo(x, y + offset)
     c.lineTo(x + 2, y + h * .32 + offset)
     c.lineTo(x + rand() * 6 - 4, y + h + offset)
     c.stroke()
    }
   }
  })
 }

 _createFoliageTexture() {
  const rand = () => this.rng.next()
  return this._texture(768, c => {
   const twig = (x, y, a, l, depth) => {
    const u = x + l * Math.cos(a), v = y + l * Math.sin(a)
    c.lineWidth = 1.2 + depth * 1.45
    c.strokeStyle = depth ? '#584d33' : '#685f2a'
    c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.stroke()
    if (depth) {
     for (let i = 0; i < 4; i++) {
      const t = .32 + i * .22
      twig(x + t * (u - x), y + t * (v - y), a + (i % 2 ? 1 : -1) * (.35 + rand() * .92), l * (.51 + rand() * .31), depth - 1)
     }
     return
    }
    const shade = rand() * 19
    for (let i = 0; i < 9; i++) {
     const t = .13 + i * .108, angle = a + (i % 2 ? 1 : -1) * (.38 + rand() * 1.14)
     const h = 65 + rand() * 31, s = 32 + rand() * 35, b = 19 + shade + rand() * 24 + 15 * (.5 - v / 768)
     const len = 18 + rand() * 26, w = 4 + rand() * 13
     c.save(); c.translate(x + t * (u - x), y + t * (v - y)); c.rotate(angle)
     for (const side of [-1, 1]) {
      c.fillStyle = 'hsl(' + h + ',' + s + '%,' + (b + side * 6) + '%)'
      c.beginPath(); c.moveTo(0, 0)
      c.bezierCurveTo(len * .2, w * side, len * .58, w * side, len, 0)
      c.fill()
     }
     c.restore()
    }
   }
   for (let i = 0; i < 10; i++) twig(384, 384, i * TAU / 10 + rand() * .38, 100 + rand() * 66, 2)
  })
 }

 _addStem(p, q, r, end, offset) {
  const V = T.Vector3
  const axis = q.clone().sub(p), length = axis.length()
  axis.normalize()
  const right = new V().crossVectors(axis, new V(1, 0, 0)).normalize()
  const front = new V().crossVectors(axis, right)
  const n = r > .14 ? 11 : r > .05 ? 7 : 4
  const base = this.pos.length / 3
  for (let j = 0; j <= n; j++) {
   const a = j * TAU / n
   const normal = right.clone().multiplyScalar(Math.cos(a)).addScaledVector(front, Math.sin(a))
   const f = .55 + 2.35 * Math.max(0, normal.dot(this.light))
   for (let k = 0; k <= 1; k++) {
    const pt = (k ? q : p).clone().addScaledVector(normal, (k ? end : r) * (1 + .07 * Math.sin(a * 4)))
    pt.addScaledVector(axis, k ? 0 : -r * .64)
    this.pos.push(...pt)
    this.uv.push(j / n * (r > .18 ? 2 : 1), offset + k * length)
    this.col.push(f, f, f * 1.04)
   }
   const i = base + 2 * j
   if (j < n) this.indices.push(i, i + 2, i + 1, i + 1, i + 2, i + 3)
  }
 }

 _addTree(x, z, height, spread) {
  const V = T.Vector3
  const rand = () => this.rng.next()
  let p = new V(x, -7, z), az = rand() * TAU
  const hue = .68 + rand() * .69, top = height - 7

  const bough = (base, direction, len, r, depth) => {
   const mid = base.clone().addScaledVector(direction, len * .46)
   const dir = direction.clone().add(new V(rand() * .54 - .27, .24, rand() * .54 - .27)).normalize()
   const end = mid.clone().addScaledVector(dir, len * .54)
   this._addStem(base, mid, r, r * .79, 0)
   this._addStem(mid, end, r * .79, r * .48, len * .46)
   if (!depth) {
    const outward = end.clone().sub(new V(x, top - 4, z)).normalize()
    const exposure = Math.max(0, outward.dot(this.light))
    const f = (.42 + rand() * .63 + 2.65 * exposure ** 2) * (.91 + .42 * outward.y)
    this.shoots.push({ end, len, color: new T.Color(f * hue, f * 1.06, f * .69 / hue) })
    return
   }
   const phase = rand() * TAU
   for (let i = 0; i < 3; i++) {
    const a = phase + i * TAU / 3, t = i === 0 ? .12 : .71 + i * .14
    const heading = dir.clone().add(new V(t * Math.sin(a), rand() * .95 - .74, t * Math.cos(a))).normalize()
    bough(i === 1 ? mid : end, heading, len * (.56 + .26 * rand()), r * .49, depth - 1)
   }
  }

  // Offset successive primary limbs about the leader. More horizontal lower
  // branches give each tree a broad skirt and a taper towards the top.
  let radius = height * .022
  for (let i = 0; i < 14; i++) {
   const t = i / 13
   const next = p.clone().add(new V(rand() * .48 - .24, height * (i === 0 ? .31 : .64 / 13), rand() * .48 - .24))
   const r = height * .018 * (1 - .89 * t)
   this._addStem(p, next, radius, r, p.y)
   az += 2.4 + rand() * .63 - .315
   const dir = new V(Math.cos(az), .08 + t * .82 + rand() * .53, Math.sin(az)).normalize()
   const len = spread * (.77 + rand() * .4) * (1 - .55 * t * t)
   bough(next, dir, len, r * .53, 2)
   p = next
   radius = r
  }
 }

 build() {
  const rand = () => this.rng.next()
  const bark = this._createBarkTexture()
  const foliage = this._createFoliageTexture()

  for (const s of [-1, 1]) {
   for (const x of [-7, 1, 8, 16, 24, 31]) {
    this._addTree(x + rand() * 3, s * (14.8 + rand() * 3) + (s > 0 && x > 6 ? 7.2 : 0), 11.2 + rand() * 6, 1.39 + rand() * .74)
   }
   for (const z of [-5, 3]) {
    this._addTree(s < 0 ? -25 : 41, z + rand() * 3, 13 + rand() * 4, 1.7)
   }
  }

  const wood = new T.BufferGeometry()
  wood.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
  wood.setAttribute('color', new T.Float32BufferAttribute(this.col, 3))
  wood.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
  wood.setIndex(this.indices)
  this.group.add(new T.Mesh(wood, new T.MeshBasicMaterial({ map: bark, vertexColors: true })))

  const leaves = new T.InstancedMesh(
   new T.PlaneGeometry(),
   new T.MeshBasicMaterial({ map: foliage, alphaTest: .32, side: T.DoubleSide }),
   this.shoots.length * 2
  )
  const o = new T.Object3D()
  this.shoots.forEach(({ end, len, color }, i) => {
   const a = rand() * Math.PI
   for (let j = 0; j < 2; j++) {
    const size = .92 + len * 1.11 + rand() * .52
    o.position.copy(end)
    o.rotation.set(rand() * 1.5 - .75, a + j * 1.57, rand() * 2 - 1, 'YXZ')
    o.scale.set(size, size * (.72 + rand() * .39), 1)
    o.updateMatrix()
    leaves.setMatrixAt(i * 2 + j, o.matrix)
    leaves.setColorAt(i * 2 + j, color)
   }
  })
  this.group.add(leaves)
 }
}

export function garden(group) {
 new ExteriorGarden(group).build()
}
