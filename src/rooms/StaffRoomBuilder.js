import { planter } from '../props/DracaenaPlanter.js'
import { RoomBuilder } from '../core/RoomBuilder.js'

export class StaffRoomBuilder extends RoomBuilder {
 constructor(section) {
  super(section, 203)
 }

 build() {
  const rand = () => this.rand()
  const white = this.mat(0xefeee8)
  const paper = this.mat(0xf4f3ec)
  const ink = this.mat(0x19191c, .54)
  const rubber = this.mat(0x28272a, .79)
  const slate = this.mat(0x353639)
  const metal = this.mat(0xa6a7a5, .32)
  const card = this.mat(0xb3946f)
  const colors = [white, card, ink, metal, slate, 0x243b62, 0x923826, 0x4b7966, 0xd4a551]
  const pick = () => this.rng.pick(colors)

  const soft = (x, y, z, w, h, d, m) => this.softBox(x, y, z, w, h, d, m, .17, 1)
  const round = (x, y, z, r, h, m, b = r) => this.cylinder(x, y, z, r, h, m, b, 14)
  const lead = (...points) => this.tube(points, .004, ink, { tubularSegments: 14, radialSegments: 5 })
  const pattern = (color, draw) => {
   const m = this.mat(color)
   m.map = this.materials.canvasTexture(256, 256, draw, { anisotropy: 4 })
   return m
  }

  const weave = pattern(0xffffff, c => {
   c.fillStyle = '#202025'; c.fillRect(0, 0, 256, 256)
   c.fillStyle = '#444447'
   for (let i = 0; i < 256; i += 4) c.fillRect(0, i, 256, 1)
  })
  const keys = pattern(0xffffff, c => {
   c.fillStyle = '#141416'; c.fillRect(0, 0, 256, 256)
   for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 18; j++) {
     if (i === 5 && j > 3 && j < 9) continue
     c.fillStyle = '#37373a'; c.fillRect(i * 42 + 2, j * 14 + 2, 37, i === 5 && j === 3 ? 81 : 12)
     c.fillStyle = '#c2c2bf'; c.fillRect(i * 42 + 5, j * 14 + 4, 7, 3)
    }
   }
  })

  const chair = (x, z, s) => {
   this.block(x, z, .58, .57)
   round(x, .239, z, .046, .33, ink)
   round(x, .316, z, .032, .21, metal)
   for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + z, u = Math.cos(a), v = Math.sin(a)
    this.box(x + .152 * u, .108, z + .152 * v, .32, .034, .046, rubber).rotation.y = -a
    round(x + .3 * u, .05, z + .3 * v, .048, .045, ink).rotation.x = Math.PI / 2
   }
   soft(x, .46, z, .49, .103, .515, rubber)
   soft(x + s * .251, .766, z, .061, .551, .488, ink).rotation.z = -s * .131
   soft(x + s * .252, .778, z, .069, .481, .442, weave).rotation.z = -s * .131
   soft(x + s * .281, .593, z, .034, .344, .074, ink).rotation.z = -s * .185
   for (const k of [-1, 1]) {
    this.box(x + s * .035, .546, z + k * .255, .044, .216, .031, ink)
    soft(x, .661, z + k * .255, .268, .035, .057, rubber)
   }
  }

  const desk = (u, z, s, n) => {
   const x = u + s * .409
   this.box(x, .751, z, .805, .034, 1.56, white)
   for (const v of [z - .691, z + .691]) {
    this.box(x, .026, v, .674, .042, .071, white)
    this.box(x, .212, v, .094, .36, .076, white)
    this.box(x, .55, v, .081, .345, .068, white)
    this.box(x, .702, v, .57, .054, .072, white)
   }
   this.box(x, .687, z, .125, .061, 1.41, white)
   chair(u + s * (1.12 + rand() * .16), z + rand() * .21 - .1, s)
   const mx = u + s * .203
   this.box(mx, .781, z, .189, .023, .255, ink)
   this.box(mx, .935, z, .045, .303, .065, slate)
   soft(mx + .059 * s, 1.093, z, .053, .364, .627, ink)
   this.box(mx + .087 * s, 1.096, z, .004, .335, .599, 0x262a30)
   this.box(mx + .09 * s, .921, z + .241, .003, .003, .009, 0xb4cdcc)
   const kx = u + s * .57
   this.box(kx, .782, z, .16, .026, .449, keys)
   soft(kx, .79, z - s * .344, .105, .05, .067, rubber)
   lead([mx, 1.013, z], [u, .829, z + .153], [u, .435, z + .273], [x, .68, z + .56])
   lead([mx, .794, z], [x, .779, z - .161], [kx, .783, z - .345 * s])
   if (n % 3 === 0) {
    soft(x, .831, z + .539, .505, .127, .352, ink)
    soft(x, .875, z + .539, .488, .094, .334, rubber)
    lead([x + .2 * s, .85, z + .64], [u + .87 * s, .589, z + .66], [u + .83 * s, .276, z + .5], [x - .2 * s, .81, z + .47])
   } else {
    for (let j = 0; j < 5; j++) this.box(x, .771 + j * .006, z + .55, .298, .006, .219, j === 2 ? pick() : paper).rotation.y = rand() * .29
    this.box(x, .805, z + .55, .014, .013, .142, ink).rotation.y = .34
   }
   round(kx, .829, z - .573, .042, .122, n % 2 ? white : slate, .036)
   round(kx, .891, z - .573, .037, .003, this.mat(0x402c1f))
   if (n % 2) {
    this.box(x, .307, z - .51, .51, .594, .345, ink)
    for (let i = 0; i < 3; i++) this.box(x + .259 * s, .145 + i * .18, z - .51, .016, .173, .337, slate)
   }
  }

  for (const [i, u] of [17.36, 20.98, 24.49].entries()) {
   this.block(u, -5.482, 1.64, 3.16)
   for (let j = 0; j < 2; j++) {
    for (const s of [-1, 1]) desk(u, -6.27 + j * 1.576, s, 4 * i + 2 * j + (s + 1) / 2)
   }
   const z = -5.48
   this.box(u, .867, z, .299, .19, .542, white)
   this.box(u, .964, z, .28, .012, .516, 0x342924)
   for (let j = 0; j < 38; j++) {
    const o = this.mesh(new this.T.SphereGeometry(1, 6, 5), this.mat([0x24432b, 0x47632c, 0x627c39][j % 3]),
     u + rand() * .249 - .124, 1.076, z + rand() * .465 - .232)
    o.scale.set(.036, .16 + rand() * .11, .05)
    o.rotation.set(rand() * 1.7 - .85, rand() * 3, rand() * 1.64 - .82)
   }
  }

  // Sage wall, rolling display and classroom supplies.
  this.box(21.56, 1.425, -1.438, 10.72, 2.85, .018, 0xa7b09c)
  const sx = 17.83
  this.block(sx, -1.945, 2.061, .841)
  for (const x of [sx - .636, sx + .636]) {
   this.box(x, .119, -1.955, .076, .057, .775, ink)
   this.box(x, .872, -1.922, .069, 1.51, .068, ink)
   for (const z of [-2.26, -1.65]) round(x, .05, z, .05, .037, rubber).rotation.x = 1.57
  }
  this.box(sx, .167, -1.923, 1.29, .061, .062, ink)
  this.box(sx, 1.58, -1.995, 2.017, 1.172, .108, ink)
  this.box(sx, 1.58, -2.051, 1.954, 1.103, .008, this.mat(0x292c30, .21))
  lead([18.239, 1.04, -1.957], [18.344, .702, -1.907], [18.519, .791, -1.923], [18.461, 1.145, -1.952])
  planter(this.section, 19.504, -2.186)
  planter(this.section, 15.083, -6.876)
  planter(this.section, 25.815, -2.198)

  const shelf = this.mat(0xf3f1e7)
  this.block(26.55, -4.969, .696, 4.946)
  for (let i = 0; i < 4; i++) {
   const z = -6.805 + i * 1.227
   for (const s of [-1, 1]) this.box(26.556, 1.103, z + s * .601, .615, 2.206, .021, shelf)
   for (let j = 0; j < 6; j++) {
    const y = .088 + j * .418
    this.box(26.55, y, z, .61, .032, 1.19, shelf)
    if (!i && j < 5) continue
    for (let k = 0; k < 3; k++) {
     if (j === 5 && rand() < .52) continue
     const v = z + k * .375 - .375
     if (rand() < .4) {
      this.box(26.506, y + .156, v, .449, .281, .354, card)
      this.box(26.28, y + .16, v, .005, .075, .137, paper)
     } else if (rand() < .53) {
      for (let l = 0; l < 5; l++) {
       const h = .242 + rand() * .115
       this.box(26.468, y + .016 + h / 2, v + l * .069 - .138, .296, h, .064, pick())
       this.box(26.318, y + .131, v + l * .069 - .138, .006, .119, .037, white)
      }
     } else {
      for (let l = 0; l < 6; l++) this.box(26.45, y + .032 + l * .039, v, .339, .038, .268, l % 2 ? paper : pick()).rotation.y = rand() * .361
     }
    }
   }
   if (!i) for (const d of [-1, 1]) this.box(26.234, 1.13, z + d * .304, .025, 2.103, .602, white)
  }

  this.block(22.84, -1.798, 3.91, .652)
  for (let i = 0; i < 4; i++) {
   const x = 21.4 + i * .953
   this.box(x, .531, -1.82, .944, .921, .619, shelf)
   for (const s of [-1, 1]) {
    this.box(x + .234 * s, .536, -2.144, .462, .889, .029, white)
    this.box(x + .057 * s, .797, -2.172, .019, .125, .023, metal)
   }
   if (i === 1) soft(x, 1.184, -1.81, .68, .39, .45, slate)
   else this.box(x, 1.118, -1.83, .39, .25, .377, card)
  }
 }
}

export function staffRoom(upper) {
 new StaffRoomBuilder(upper()).build()
}
