import { RoomBuilder } from '../core/RoomBuilder.js'

// Second-floor classrooms. All positions are in plan coordinates.
export class ClassroomBuilder extends RoomBuilder {
 constructor(upperFactory) {
  super(upperFactory(), 381)
  this.upperFactory = upperFactory
 }

 _createBackGeometry() {
  const strips = []
  const vertex = (u, t) => {
   const x = u * (.178 + .05 * t)
   return [x, t * .387 + .021 * (1 - u * u) * t, .163 + .094 * t - .056 * u * u + .018 * Math.sin(t * 5)]
  }
  const ribbon = (a, b, y, h) => {
   const A = vertex(a, y), B = vertex(b, y), C = vertex(b, h), D = vertex(a, h)
   strips.push(...A, ...B, ...C, ...A, ...C, ...D)
  }
  for (let i = 0; i < 15; i++) {
   const a = -1 + 2 * i / 15, b = a + 2 / 15
   ribbon(a, b, 0, .117)
   ribbon(a, b - .023, .117, .703)
   ribbon(a, b, .703, 1)
  }
  const back = new this.T.BufferGeometry()
  back.setAttribute('position', new this.T.Float32BufferAttribute(strips, 3))
  back.setAttribute('uv', new this.T.Float32BufferAttribute(new Float32Array(strips.length / 3 * 2), 2))
  back.computeVertexNormals()
  return back
 }

 build() {
  const rand = () => this.rand()
  const white = this.mat(0xf1f0eb, .42)
  const ink = this.mat(0x202126, .42)
  const rubber = this.mat(0x131316)
  const grey = this.mat(0x919398, .31)
  const glass = this.mat(0x373a40, .18)
  const shell = this.mat(0x26262a, .44)
  shell.side = this.T.DoubleSide

  const soft = (x, y, z, w, h, d, m) => this.softBox(x, y, z, w, h, d, m, .11, 1)
  const cable = points => this.tube(points, .004, rubber, { tubularSegments: 15, radialSegments: 4 })

  // Flexible plastic back with fanned cutouts and a solid upper rim.
  const back = this._createBackGeometry()

  const chair = (x, z, s, coat) => {
   const yaw = (rand() - .5) * .24
   soft(x, .446, z, .425, .052, .429, ink).rotation.y = yaw
   this.mesh(back, shell, x, .443, z).rotation.y = yaw + (s < 0 ? Math.PI : 0)
   for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
     const u = x + a * .176 + b * yaw * .169
     const v = z + b * .169 - a * yaw * .176
     this.box(u, .222, v, .019, .423, .019, white).rotation.x = -b * .138
     this.box(u, .012, v + b * .029, .022, .024, .022, rubber)
    }
   }
   if (coat) {
    const cloth = this.mat(rand() > .5 ? 0x373946 : 0xc68923, .94)
    for (let j = 0; j < 7; j++) {
     soft(x, .366 + .081 * j, z + s * (.289 - .046 * j / 6), .508 - .01 * j, .132, .136, cloth).rotation.z = .055 * Math.sin(j)
    }
    for (const a of [-1, 1]) soft(x + a * .211, .565, z + .277 * s, .145, .465, .17, cloth).rotation.z = a * .13
   }
  }

  const laptop = (x, z, s) => {
   const body = rand() > .42 ? ink : grey
   this.box(x, .787, z, .349, .017, .24, body)
   for (let i = 0; i < 5; i++) this.box(x, .798, z + s * (i * .02 - .084), .312, .006, .016, rubber)
   this.box(x, .797, z + s * .068, .12, .004, .067, glass)
   const lid = z - s * .145
   this.box(x, .903, lid, .349, .22, .012, body).rotation.x = -s * .238
   this.box(x, .903, lid + s * .007, .332, .198, .003, glass).rotation.x = -s * .238
   if (rand() < .4) {
    soft(x + .252, .795, z, .062, .032, .097, ink)
    cable([[x + .252, .794, z], [x + .242, .783, z - s * .131], [x + .187, .786, z - s * .234], [x + .218, .784, z - s * .276], [x + .135, .783, z - s * .338]])
   }
  }

  const island = (x, z, coat = false) => {
   this.block(x, z, 1.67, 2.284)
   for (const s of [-1, 1]) {
    const v = z + s * .362
    this.box(x, .758, v, 1.668, .031, .721, ink)
    this.box(x, .774, v, 1.668, .009, .721, white)
    for (const a of [-1, 1]) {
     for (const b of [-1, 1]) {
      this.box(x + a * .784, .38, v + b * .31, .041, .73, .041, white)
      this.box(x + a * .784, .012, v + b * .31, .04, .024, .04, rubber)
     }
     const u = x + a * .417
     chair(u, z + s * (.828 + rand() * .105), s, coat && a === 1 && s === 1)
     if (rand() < .52) {
      laptop(u, z + s * .434, s)
     } else if (rand() < .3) {
      this.box(u, .793, v, .218, .026, .284, 0xc0ad8e).rotation.y = .14
      this.box(u, .807, v, .208, .006, .27, white).rotation.y = .14
      this.box(u + .055, .818, v, .012, .012, .15, ink).rotation.y = -.23
     }
    }
    this.box(x, .781, z + s * .077, .322, .007, .062, ink)
    for (const u of [-.096, 0, .096]) this.box(x + u, .785, z + s * .077, .062, .002, .042, 0x414244)
   }
  }

  const display = (x, z, a) => {
   const api = this.upperFactory(x, z, a)
   const b = api.box
   api.block(0, 0, 2.04, .71)
   b(0, 1.587, 0, 2.036, 1.183, .089, rubber)
   b(0, 1.594, .046, 1.979, 1.113, .006, glass)
   b(0, 1.006, .049, .101, .009, .005, grey)
   b(0, .176, 0, 1.254, .05, .058, ink)
   for (const s of [-1, 1]) {
    b(.579 * s, .799, 0, .061, 1.357, .066, ink)
    b(.579 * s, .094, 0, .071, .061, .699, ink)
    for (const t of [-1, 1]) {
     api.cylinder(.579 * s, .036, .303 * t, .036, .042, rubber, .036, 10).rotation.z = Math.PI / 2
    }
   }
   const points = [[.41, 1.26, -.063], [.37, .416, -.089], [.521, .021, -.231], [.226, .009, -.39], [-.031, .009, -.259], [.291, .009, -.21]]
   cable(points.map(([u, y, v]) => [x + u * Math.cos(a) + v * Math.sin(a), y, z + v * Math.cos(a) - u * Math.sin(a)]))
  }

  const instructor = (x, z, s) => {
   this.block(x, z, 1.6, .77)
   this.box(x, .758, z, 1.6, .04, .77, white)
   for (const a of [-1, 1]) {
    this.box(x + .666 * a, .382, z, .071, .714, .12, white)
    this.box(x + .666 * a, .032, z, .068, .04, .667, white)
   }
   this.box(x, 1.083, z, .526, .301, .036, ink)
   this.box(x, .894, z, .042, .232, .045, ink)
   this.box(x, .792, z, .226, .027, .157, ink)
   this.box(x, .79, z + .221 * s, .391, .024, .115, ink)
  }

  const bin = (x, z) => {
   this.cylinder(x, .273, z, .197, .54, ink, .155, 10)
   this.cylinder(x, .557, z, .205, .037, rubber, .198, 10)
   this.block(x, z, .385, .385)
  }

  const mural = this.mat(0xffffff)
  mural.map = this.materials.loader.load('./assets/images/festival.jpg')
  mural.map.colorSpace = this.T.SRGBColorSpace
  mural.map.anisotropy = 8
  for (const x of [-9.015, 7.715]) {
   this.box(x, 1.43, -4.315, 2.52, 2.74, .01, mural).rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2
   for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
     this.box(x, .214 + i * .304, -4.315 + s * 1.41, .016, .305, .302, [0x395179, 0x68a1bc, 0xc48557, 0xddb137, 0x242b3d][(i + (s + 1) * 2) % 5])
    }
   }
  }

  // W201 has an open teaching area opposite the entry.
  for (const x of [-7.21, -4.36, -1.47]) for (const z of [-5.996, -3.026]) island(x, z)
  island(1.134, -5.875)
  display(5.45, -4.38, -Math.PI / 2)
  instructor(5.94, -6.69, 1)
  bin(7.23, -1.82)

  // W204 runs along the east facade, with a lockable tambour cabinet.
  for (const z of [-5.85, -2.61, .64, 3.737]) {
   for (const x of [28.673, 31.517]) island(x, z, z === 3.737 && x > 30)
  }
  display(30.378, 5.984, Math.PI)
  instructor(28.447, 6.519, -1)
  this.block(32.37, 6.598, 1.206, .531)
  this.box(32.37, 1, 6.598, 1.206, 2, .531, grey)
  for (let i = 0; i < 37; i++) this.box(31.83 + i * .03, 1.008, 6.319, .027, 1.824, .025, 0xb7b9ba)
  for (const x of [32.299, 32.441]) this.box(x, 1.047, 6.281, .019, .274, .052, ink)

  // W205/206 share a cross aisle through the open folding partition.
  for (const x of [9.06, 13.314, 16.319, 24.736, 27.792, 30.834]) {
   for (const z of [9.476, 12.761]) island(x, z, x === 24.736 && z < 10)
  }
  display(18.722, 13.43, -Math.PI / 2)
  display(22.219, 13.43, Math.PI / 2)
  instructor(9.651, 14.803, -1)
  instructor(31.74, 14.803, -1)
  bin(8.35, 7.665)
  bin(32.79, 7.643)
 }
}

export function classrooms(upper) {
 new ClassroomBuilder(upper).build()
}
