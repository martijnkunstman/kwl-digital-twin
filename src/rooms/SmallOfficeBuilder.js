import { planter } from '../props/DracaenaPlanter.js'
import { RoomBuilder } from '../core/RoomBuilder.js'

const TAU = Math.PI * 2

export class SmallOfficeBuilder extends RoomBuilder {
 constructor(section) {
  super(section, 207)
 }

 build() {
  const rand = () => this.rand()
  const steel = this.mat(0x92969a, .34)
  const coal = this.mat(0x252629, .48)
  const white = this.mat(0xf2f1e9)
  const oak = this.mat(0xd0a877, .51)
  steel.metalness = .49
  const grey = this.mat(0x56595d)
  const amber = this.mat(0xb87542)
  const paper = this.mat(0xeee9da)

  const soft = (x, y, z, w, h, d, r, m) => this.roundedBox(x, y, z, w, h, d, r, m, 2)
  const disc = (x, y, z, r, h, m, bottom = r) => this.cylinder(x, y, z, r, h, m, bottom, 36)
  const tube = (points, r, m, loop = false) => this.tube(points, r, m, { closed: loop })
  const paint = draw => this.materials.canvasTexture(512, 512, draw, { anisotropy: 4 })

  const ao = this.materials.radialShadowMaterial({
   size: 512,
   opacity: .64,
   stops: [[0, '#1d1510'], [.52, '#1d1510a2'], [1, '#1d151000']]
  })
  const shadow = (x, z, w, d) => this.shadowBlob(x, z, w, d, ao, .005)

  const weave = paint(c => {
   c.fillStyle = '#e4e1dc'; c.fillRect(0, 0, 512, 512)
   for (let i = 0; i < 512; i += 3) {
    c.fillStyle = '#44342333'; c.fillRect(i, 0, 1, 512)
    c.fillStyle = '#ffffff88'; c.fillRect(0, i, 512, 1)
   }
   for (let i = 0; i < 32000; i++) {
    c.fillStyle = rand() < .52 ? '#ffffff65' : '#30251844'
    c.fillRect(512 * rand(), 512 * rand(), 5 * rand(), 1)
   }
  })
  const cloth = this.mat(0x54676b, .93)
  const thread = this.mat(0x34484b)
  const linen = this.mat(0xe5dac0, .89)
  for (const m of [cloth, linen, amber, grey]) {
   m.map = m.bumpMap = weave
   m.bumpScale = .0014
  }

  const grain = paint(c => {
   c.fillStyle = '#f8f6f2'; c.fillRect(0, 0, 512, 512)
   for (let i = 0; i < 2800; i++) {
    const y = rand() * 512, x = rand() * 512 - 220
    c.beginPath(); c.moveTo(x, y)
    c.quadraticCurveTo(x + 115, y + Math.sin(y * .04) * 8, x + rand() * 410, y + 2)
    c.strokeStyle = rand() < .65 ? '#5c391013' : '#ffffffae'
    c.stroke()
   }
  })
  oak.map = oak.bumpMap = grain
  oak.bumpScale = .0006

  // Two two-seat sofas face each other across the low table.
  const cz = 5.94
  for (const side of [-1, 1]) {
   const x = 6.2 + side * 1.065
   this.block(x, cz, .79, 1.88)
   shadow(x, cz, 1.02, 2.52)
   for (const z of [cz - .8, cz + .8]) {
    for (const s of [-1, 1]) {
     disc(x + s * .29, .092, z, .034, .17, oak, .025)
     disc(x + s * .29, .009, z, .025, .018, coal)
    }
   }
   soft(x, .23, cz, .77, .17, 1.86, .043, cloth)
   soft(x + side * .293, .564, cz, .165, .66, 1.84, .054, cloth).rotation.z = -side * .059
   for (const s of [-1, 1]) {
    soft(x, .443, cz + s * .861, .79, .389, .15, .043, cloth)
    const z = cz + s * .39
    soft(x - side * .081, .378, z, .631, .148, .768, .058, cloth)
    soft(x + side * .151, .672, z, .194, .497, .766, .085, cloth).rotation.z = -side * .143
    const seam = []
    for (let j = 0; j < 40; j++) {
     const f = t => Math.sign(t) * Math.pow(Math.abs(t), .27)
     seam.push([x - side * .081 + .315 * f(Math.cos(j * TAU / 40)), .392, z + .384 * f(Math.sin(j * TAU / 40))])
    }
    tube(seam, .0027, thread, true)
    for (const offset of [-.171, .171]) {
     disc(x + side * .052, .68, z + offset, .016, .009, thread).rotation.z = Math.PI / 2
    }
   }
   const pillow = soft(x - side * .068, .634, cz + side * .53, .183, .406, .423, .088, side > 0 ? amber : linen)
   pillow.rotation.set(side * .127, -.32, -side * .27)
  }

  this.block(6.2, cz, .642, .642)
  shadow(6.2, cz, 1.24, 1.24)
  disc(6.2, .46, cz, .358, .038, oak)
  this.torus(6.2, .475, cz, .354, .006, oak, 8, 56)
  disc(6.2, .429, cz, .202, .027, coal)
  for (let i = 0; i < 3; i++) {
   const dx = Math.cos(i * TAU / 3), dz = Math.sin(i * TAU / 3)
   tube([[6.2 + dx * .167, .439, cz + dz * .167], [6.2 + dx * .27, .01, cz + dz * .27]], .019, coal)
  }

  // A pair of journals and a stoneware cup.
  this.box(6.12, .488, 5.91, .222, .017, .26, linen).rotation.y = .12
  this.box(6.12, .498, 5.91, .224, .003, .261, thread).rotation.y = .12
  this.box(6.104, .501, 5.888, .16, .002, .031, white).rotation.y = .12
  disc(6.394, .526, 6.01, .044, .094, white, .035)
  disc(6.394, .5733, 6.01, .038, .002, this.mat(0x49332b))
  this.mesh(new this.T.TorusGeometry(.028, .006, 8, 20), white, 6.439, .532, 6.01)

  // Workstation against the left wall, with cable channel and mobile pedestal.
  this.block(5.086, 3.27, .785, 1.79)
  shadow(5.086, 3.27, .95, 2.1)
  soft(5.086, .744, 3.27, .785, .04, 1.79, .008, oak)
  soft(5.086, .765, 3.27, .786, .009, 1.792, .003, white)
  for (const z of [2.474, 4.066]) {
   this.box(5.085, .375, z, .075, .704, .098, white)
   soft(5.085, .044, z, .664, .053, .08, .008, white)
   for (const x of [4.809, 5.361]) disc(x, .012, z, .029, .024, coal)
  }
  this.box(4.905, .65, 3.27, .17, .13, 1.57, white)
  soft(5.073, .325, 3.743, .642, .556, .428, .009, white)
  for (let i = 0; i < 3; i++) {
   this.box(5.401, .144 + i * .181, 3.743, .019, .174, .412, white)
   this.box(5.416, .194 + i * .181, 3.743, .029, .013, .124, steel)
  }
  this.block(5.838, 3.075, .612, .612)
  shadow(5.838, 3.075, 1.1, 1.1)
  for (let i = 0; i < 5; i++) {
   const dx = Math.cos(i * TAU / 5), dz = Math.sin(i * TAU / 5)
   tube([[5.838, .147, 3.075], [5.838 + dx * .295, .087, 3.075 + dz * .295]], .021, coal)
   disc(5.838 + dx * .295, .045, 3.075 + dz * .295, .037, .066, coal).rotation.z = Math.PI / 2
  }
  disc(5.838, .253, 3.075, .031, .32, steel)
  soft(5.838, .443, 3.075, .481, .106, .484, .048, grey)
  soft(6.066, .739, 3.075, .094, .591, .456, .045, grey).rotation.z = -.109
  for (const s of [-1, 1]) {
   const z = 3.075 + s * .253
   tube([[5.855, .409, 3.075], [5.855, .439, z], [5.855, .652, z]], .016, coal)
   soft(5.852, .658, z, .228, .033, .068, .015, coal)
  }
  soft(4.929, .782, 3.133, .203, .025, .252, .011, coal)
  this.box(4.882, .936, 3.133, .042, .301, .083, coal)
  soft(4.937, 1.092, 3.133, .061, .356, .601, .014, coal)
  this.box(4.969, 1.097, 3.133, .004, .321, .578, this.mat(0x19232f, .22))
  tube([[4.903, 1.016, 3.16], [4.778, .842, 3.254], [4.733, .783, 3.351], [4.692, .713, 3.371]], .005, coal)
  soft(5.304, .784, 3.128, .142, .025, .443, .008, coal)
  for (let i = 0; i < 5; i++) {
   for (let j = 0; j < 17; j++) this.box(5.254 + i * .025, .801, 2.928 + j * .025, .021, .009, .021, grey)
  }
  soft(5.298, .794, 2.771, .099, .048, .067, .022, coal)
  for (let i = 0; i < 4; i++) {
   this.box(5.104, .781 + i * .025, 3.784, .28, .024, .215, [thread, amber, paper, grey][i]).rotation.y = .22 * rand()
  }
  planter(this.section, 7.38, 1.485)
 }
}

export function smallOffice(section) {
 new SmallOfficeBuilder(section).build()
}
