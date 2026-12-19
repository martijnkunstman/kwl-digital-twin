import { RoomBuilder } from '../core/RoomBuilder.js'

const TAU = Math.PI * 2

// Student lounge. Photo details rectified from the vertical garden and corkboard.
export class LoungeBuilder extends RoomBuilder {
 constructor(section) {
  super(section, 762)
 }

 _add(geo, mat, x = 0, y = 0, z = 0, parent = this.group) {
  const o = this.mesh(geo, mat, x, y, z, parent)
  o.castShadow = o.receiveShadow = true
  return o
 }

 _disk(x, y, z, r, h, m, parent = this.group) {
  return this._add(new this.T.CylinderGeometry(r, r, h, 40), m, x, y, z, parent)
 }

 _pipe(a, b, r, m, parent = this.group) {
  const o = this.rod(a, b, r, m, 8, parent)
  o.castShadow = o.receiveShadow = true
  return o
 }

 _torus(x, y, z, r, w, m) {
  const o = this.torus(x, y, z, r, w, m, 8, 40)
  o.castShadow = o.receiveShadow = true
  return o
 }

 _fabric(x, y, z, w, h, d, m, parent = this.group) {
  const o = this._add(new this.T.SphereGeometry(1, 28, 16), m, x, y, z, parent)
  o.scale.set(w, h, d)
  return o
 }

 _padded(w, h, d, r, m, x, y, z, parent = this.group) {
  const o = this.roundedBox(x, y, z, w, h, d, r, m, 2, parent)
  o.castShadow = o.receiveShadow = true
  return o
 }

 // Bent plywood / injection moulded seats, with curved front lips.
 _mould(w, d, h, m, pivot, back) {
  const g = new this.T.BoxGeometry(w, h, d, 20, 1, 16)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
   const u = p.getX(i) * 2 / w, v = p.getZ(i) * 2 / d
   const x = u * w * .5 * (1 - .09 * v ** 8)
   const y = p.getY(i) + (back ? .054 : .022) * u * u + (back ? .012 * v * v : .023 * v - .038 * v ** 8)
   const z = v * d * .5 * (1 - .09 * u ** 8)
   p.setXYZ(i, x, y, z)
  }
  g.computeVertexNormals()
  const o = this._add(g, m, 0, back ? .807 : .449, back ? .25 : 0, pivot)
  if (back) o.rotation.x = -1.396
 }

 _trim(points, r, m, parent, loop = false) {
  const o = this.tube(points, r, m, { tubularSegments: Math.max(14, points.length * 2), radialSegments: 6, closed: loop, parent })
  o.castShadow = o.receiveShadow = true
  return o
 }

 _photo(name) {
  const t = this.materials.loader.load('./assets/images/' + name + '.jpg')
  t.colorSpace = this.T.SRGBColorSpace
  t.anisotropy = 8
  return new this.T.MeshStandardMaterial({ map: t })
 }

 // Linen slubs, lacquer scratches and wood fibres at different scales.
 _finishTexture(type) {
  const rand = () => this.rand()
  const t = this.materials.canvasTexture(512, 512, (c, w, h) => {
   const pixels = c.createImageData(w, h)
   for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
     const warp = y + 3 * Math.sin(x * .02454 + y * .048) + Math.cos(x * .01227 + y * .11)
     const grain = type === 'oak' ? 13 * Math.sin(warp * .44) + 5 * Math.cos(warp * 2.7) :
      type === 'linen' ? ((x % 4 === 0 || y % 4 === 0) ? -28 : 6) + 11 * Math.cos(y * 1.57 + x * .06) : 0
     const v = 229 + (rand() - .5) * (type === 'linen' ? 67 : 28) + grain
     const k = 4 * (w * y + x)
     pixels.data[k] = pixels.data[k + 1] = pixels.data[k + 2] = v
     pixels.data[k + 3] = 255
    }
   }
   c.putImageData(pixels, 0, 0)
   for (let i = 0; i < 840; i++) {
    c.save()
    c.translate(w * rand(), h * rand())
    c.rotate(type === 'oak' ? rand() * .08 : type === 'linen' ? Math.floor(2 * rand()) * Math.PI / 2 : rand() * TAU)
    c.fillStyle = rand() > .62 ? '#553422' : '#ffffff'
    c.globalAlpha = .12 * rand()
    c.fillRect(0, 0, (type === 'oak' ? 122 : 26) * rand(), 1.4 * rand())
    c.restore()
   }
   if (type === 'wear') {
    for (let i = 0; i < 9; i++) {
     const x = rand() * w, y = rand() * h
     c.beginPath(); c.arc(x, y, 11 + rand() * 11, rand() * 2, 3 + rand() * 3)
     c.strokeStyle = 'rgba(120,98,80,.11)'; c.lineWidth = rand() * 2; c.stroke()
    }
   }
  }, { anisotropy: 4, repeat: true })
  if (type === 'linen') t.repeat.set(3, 1.3)
  return t
 }

 build() {
  const dark = this.mat(0x282728, .45)
  const ink = this.mat(0x343747)
  const wood = this.mat(0xbf9464)
  const edge = this.mat(0xd6b588)
  const steel = this.mat(0x979498, .3)
  const white = this.mat(0xf8f5ed)
  const blue = this.mat(0x44488c)
  const blush = this.mat(0xe4c6bf)
  const sage = this.mat(0xc8ceb9)

  const shade = this.materials.radialShadowMaterial({
   size: 128,
   opacity: .54,
   stops: [[0, '#1c130e'], [.55, 'rgba(28,19,14,.62)'], [1, 'rgba(28,19,14,0)']]
  })
  const shadow = (x, z, w, d) => {
   const o = this.shadowBlob(x, z, w, d, shade, .005)
   o.receiveShadow = true
  }

  const leaves = this._photo('foliage')
  leaves.map.wrapS = this.T.MirroredRepeatWrapping
  leaves.map.repeat.x = 3.13
  leaves.color.multiplyScalar(1.45)
  leaves.bumpMap = leaves.map
  leaves.bumpScale = .035

  this.box(-4.33, 1.43, 1.04, .18, 2.77, 3.86, this.mat(0x233015))
  this.block(-4.33, 1.04, .35, 3.86)
  const garden = new this.T.PlaneGeometry(3.86, 2.76, 160, 100)

  const laminate = this.mat(0x333333, .46)
  const rubber = this.mat(0x161717, .8)
  const linen = this._finishTexture('linen')
  const oak = this._finishTexture('oak')
  const wear = this._finishTexture('wear')
  for (const material of [wood, edge, blush, ink, sage, blue, laminate]) {
   const map = [wood, edge].includes(material) ? oak : [blush, ink, sage].includes(material) ? linen : wear
   material.map = material.bumpMap = material.roughnessMap = map
   material.bumpScale = map === linen ? .0016 : .00055
   material.color.multiplyScalar(1.22)
   material.roughness = map === linen ? .99 : map === oak ? .62 : .5
  }
  steel.metalness = .42
  steel.roughness = .29

  this.rng.seed = 762
  for (let i = 0; i < garden.attributes.position.count; i++) garden.attributes.position.setZ(i, .062 * this.rand())
  garden.computeVertexNormals()
  this._add(garden, leaves, -4.23, 1.43, 1.04).rotation.y = Math.PI / 2

  const neonMap = this.materials.canvasTexture(1024, 512, (c, w, h) => {
   c.font = '900 260px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'
   c.lineJoin = 'round'; c.shadowColor = '#fc00ff'
   for (const blur of [115, 75, 38, 18, 8]) {
    c.shadowBlur = blur
    c.lineWidth = blur === 8 ? 4 : 9
    c.strokeStyle = blur === 8 ? '#fff3fe' : '#ff2bda'
    c.strokeText('GROW', w / 2, h / 2, 820)
   }
  }, { anisotropy: 0 })
  const neon = new this.T.MeshBasicMaterial({ map: neonMap, transparent: true, depthWrite: false, blending: this.T.AdditiveBlending, color: new this.T.Color(4, 2.2, 4) })
  const sign = this._add(new this.T.PlaneGeometry(1.27, .635), neon, -4.12, 1.65, 1.05)
  sign.rotation.y = Math.PI / 2
  sign.castShadow = false
  const glow = new this.T.PointLight(0xff29df, .37, 1.48)
  glow.position.set(-3.92, 1.65, 1.05)
  this.group.add(glow)

  // Round table, blue moulded seats
  const cx = -2.53, cz = 1.09
  shadow(cx, cz, 2.84, 2.84)
  const tableStart = this.group.children.length
  this._disk(cx, .75, cz, .754, .052, wood)
  this._disk(cx, .779, cz, .75, .008, edge)
  this._torus(cx, .773, cz, .75, .009, wood)
  this._torus(cx, .73, cz, .75, .006, wood)
  this._disk(cx, .714, cz, .245, .023, dark)
  this._disk(cx, .055, cz, .102, .034, steel)
  this._torus(cx, .025, cz, .4, .009, rubber)
  this._disk(cx, .37, cz, .059, .72, steel)
  this._disk(cx, .024, cz, .402, .042, dark)

  // The standing-height oval has a pair of cable hatches in its top.
  for (const piece of this.group.children.slice(tableStart)) {
   piece.position.z = cz + 1.23 * (piece.position.z - cz)
   piece.position.y *= 1.32
   piece.scale.set(1, 1.32, 1.23)
  }
  for (const dz of [-.42, .42]) {
   this._padded(.155, .012, .33, .005, dark, cx, 1.037, cz + dz)
   this._padded(.134, .012, .283, .004, rubber, cx, 1.04, cz + dz)
   this.box(cx - .02, 1.047, cz + dz, .007, .002, .259, steel)
  }
  this.block(cx, cz, 1.42, 1.76)

  for (let i = 0; i < 5; i++) {
   const a = TAU * i / 5 + .29, r = i === 1 ? 1.12 : .945
   const x = cx + Math.sin(a) * r
   let z = cz + Math.cos(a) * r
   z = cz + (z - cz) * 1.21
   const pivot = new this.T.Group()
   this.group.add(pivot)
   pivot.position.set(x, .292, z)
   pivot.rotation.y = a + this.rand() * .21
   shadow(x, z, .89, .89)
   this.block(x, z, .47, .47)
   for (const dx of [-.195, .195]) {
    for (const dz of [-.206, .206]) {
     this._pipe([dx, -.28, dz], [dx, .023, dz], .014, steel, pivot)
     this._disk(dx, -.277, dz, .017, .03, rubber, pivot)
    }
    this._pipe([dx, -.006, -.206], [dx, -.006, .206], .012, steel, pivot)
   }
   this._pipe([-.195, -.006, -.206], [.195, -.006, -.206], .015, steel, pivot)
   this._mould(.466, .439, .021, blue, pivot, false)
   this._mould(.473, .149, .019, blue, pivot, true)
   this._pipe([-.191, .419, -.13], [.191, .419, -.13], .013, dark, pivot)
   this._pipe([-.191, .426, .138], [.191, .426, .138], .013, dark, pivot)
   for (const dx of [-.195, .195]) {
    this._trim([[dx, .017, -.206], [dx, .37, -.163], [dx, .417, -.128], [dx, .423, .127], [dx, .37, .163], [dx, .017, .206]], .014, dark, pivot)
    for (const dz of [-1, 1]) this._disk(dx, .014, dz * .206, .016, .028, rubber, pivot)
    this._trim([[dx, .41, .118], [dx, .471, .178], [dx, .566, .195], [dx, .85, .23]], .014, blue, pivot)
    for (const y of [.773, .84]) {
     const zPin = .23 + (y - .85) * .17
     this._pipe([dx, y, zPin], [dx, y, zPin + .016], .006, steel, pivot)
    }
   }
  }

  // Woven metal shades and exposed warm lamps.
  const pink = this.mat(0xee90c9, .35)
  const bulb = new this.T.MeshBasicMaterial({ color: new this.T.Color(16, 8, 2.4) })
  for (let i = -1; i <= 1; i++) {
   const z = cz + i * .609, y = 2.095 + Math.abs(i) * .055, m = i ? pink : dark
   this._disk(cx, 2.823, z, .062, .047, white)
   this._pipe([cx, 2.817, z], [cx, y + .142, z], .005, m)
   this._disk(cx, y + .114, z, .037, .096, m)
   this._fabric(cx, y + .017, z, .055, .068, .055, bulb)
   this._torus(cx, y - .061, z, .177, .005, m)
   this._torus(cx, y + .113, z, .057, .006, m)
   for (let k = 0; k < 24; k++) {
    const dx = Math.cos(TAU * k / 24), dz = Math.sin(TAU * k / 24)
    this._pipe([cx + dx * .056, y + .112, z + dz * .056], [cx + dx * .177, y - .061, z + dz * .177], .0042, m)
   }
  }

  // Spare steel stools against the ends of the planting wall.
  for (const z of [-.586, 2.681]) {
   const x = -3.883
   shadow(x, z, .81, .81)
   this._disk(x, .733, z, .182, .033, dark)
   this._torus(x, .736, z, .178, .009, rubber)
   this._torus(x, .235, z, .175, .014, dark)
   for (let j = 0; j < 4; j++) {
    const u = Math.sin(j * TAU / 4 + .25), v = Math.cos(j * TAU / 4 + .25)
    this._pipe([x + .198 * u, .012, z + .198 * v], [x + .121 * u, .72, z + .121 * v], .015, dark)
    this._disk(x + .198 * u, .014, z + .198 * v, .019, .028, rubber)
   }
   this.block(x, z, .405, .405)
  }

  // Printer station on the solid stretch of wall before the WC doors.
  const pc = .84, ivory = this.mat(0xdcdad4), screen = this.mat(0x15161a, .16), grass = this.mat(0x78a443)
  shadow(.341, pc, 1.02, 1.26)
  this.block(.332, pc, .745, .91)
  this._padded(.705, .72, .799, .018, dark, .343, .412, pc)
  for (const x of [.103, .58]) for (const z of [pc - .312, pc + .312]) this._disk(x, .045, z, .037, .084, rubber)
  for (let j = 0; j < 3; j++) {
   const y = .161 + j * .162
   this._padded(.051, .154, .699, .009, ivory, -.023, y, pc)
   this.box(-.052, y + .023, pc, .013, .043, .218, dark)
   this.box(-.062, y + .038, pc, .012, .014, .219, steel)
   this.box(-.051, y - .032, pc - .26, .006, .02, .057, white)
  }
  this._padded(.71, .181, .817, .015, ivory, .329, .64, pc)
  this._padded(.641, .188, .19, .015, ivory, .339, .818, pc - .306)
  this.box(.61, .812, pc, .166, .178, .76, dark)
  this.box(.21, .733, pc + .048, .318, .012, .401, white)
  this._padded(.741, .109, .86, .021, rubber, .328, .95, pc)
  this._padded(.642, .093, .695, .026, dark, .347, 1.045, pc)
  this._padded(.541, .063, .335, .021, rubber, .355, 1.117, pc - .146)
  this.box(.355, 1.099, pc + .169, .443, .022, .28, ivory)
  this._padded(.154, .044, .276, .01, dark, -.077, .949, pc - .166).rotation.z = .51
  this.box(-.094, .972, pc - .166, .116, .009, .221, this.mat(0x344c6c)).rotation.z = .51
  this.box(-.046, .661, pc - .261, .018, .012, .019, bulb)

  // Blue recycling lid, white trolley with an open stackable green crate,
  // and a hinged waste bin. Leave the path into the lobby clear.
  for (const z of [.035, 2.204]) {
   this.block(.42, z, .518, .513)
   shadow(.42, z, .811, .811)
   this._padded(.478, .661, .461, .032, dark, .42, .337, z)
   const lid = z < 1 ? this.mat(0x317ba5) : rubber
   this._padded(.488, .089, .485, .023, lid, .42, .696, z)
   this._padded(.153, .011, .346, .005, rubber, .42, .741, z)
   this.box(.178, .445, z, .018, .265, .288, z < 1 ? grass : steel)
   if (z < 1) for (let k = 0; k < 4; k++) this.box(.166, .524 - k * .043, z, .006, .013, .173 - k * .015, white)
  }

  const bz = 1.58
  this.block(.432, bz, .534, .517)
  shadow(.432, bz, .896, .897)
  this._padded(.51, .607, .538, .016, ivory, .432, .358, bz)
  for (const x of [.231, .645]) for (const z of [bz - .211, bz + .211]) this._disk(x, .041, z, .039, .079, dark)
  this.box(.17, .595, bz, .022, .038, .256, steel)
  this.box(.421, .697, bz, .405, .044, .508, grass)
  for (const s of [-1, 1]) {
   for (let i = 0; i < 4; i++) {
    const y = .72 + i * .052
    this.box(.421 + s * .193, y, bz, .024, .027, .497, grass)
    this.box(.421, y, bz + s * .243, .406, .027, .024, grass)
   }
   for (let i = -3; i <= 3; i++) {
    this.box(.421 + s * .193, .793, bz + i * .076, .024, .166, .028, grass)
    this.box(.421 + i * .062, .793, bz + s * .243, .026, .166, .024, grass)
   }
  }

  // Wall graphic and switched-off TV with soft reflections of the pendants.
  const mural = this._photo('festival')
  this._add(new this.T.PlaneGeometry(2.411, 2.728), mural, .747, 1.437, .661).rotation.y = -Math.PI / 2
  this._padded(.087, .841, 1.476, .023, rubber, .65, 1.957, pc)
  const reflection = this.materials.canvasTexture(768, 432, (c, w, h) => {
   const gradient = c.createLinearGradient(0, 0, w, h)
   gradient.addColorStop(0, '#101013'); gradient.addColorStop(.71, '#242325'); gradient.addColorStop(1, '#383638')
   c.fillStyle = gradient; c.fillRect(0, 0, w, h)
   for (let j = -1; j < 2; j++) {
    const x = 383 + j * 153, y = 173 - Math.abs(j) * 17
    const g = c.createRadialGradient(x, y, 0, x, y, 44)
    g.addColorStop(0, '#ffd3a0'); g.addColorStop(.21, '#ba8267'); g.addColorStop(.37, '#94685144'); g.addColorStop(1, '#94685100')
    c.fillStyle = g; c.fillRect(x - 45, y - 45, 90, 90)
   }
  }, { anisotropy: 0 })
  screen.color.set(0xffffff)
  screen.map = reflection
  this._add(new this.T.PlaneGeometry(1.43, .8), screen, .603, 1.957, pc).rotation.y = -Math.PI / 2
  this._trim([[.661, 1.596, pc + .16], [.722, 1.469, pc + .195], [.72, 1.129, pc + .177], [.631, .932, pc + .109]], .007, dark, this.group)
 }
}

export function lounge(section) {
 new LoungeBuilder(section).build()
}
