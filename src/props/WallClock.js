import * as T from 'three'

const TAU = Math.PI * 2
const dialCache = new Map()

function getDialMaterial(materials, style) {
 if (!dialCache.has(style)) {
  const numbered = style === 'numbered'
  const map = materials.canvasTexture(256, 256, g => {
   g.translate(128, 128)
   g.fillStyle = numbered ? '#141417' : '#232424'
   g.fillRect(-128, -128, 256, 256)
   g.fillStyle = '#ffffff'
   for (let i = 0; i < 60; i++) {
    if (numbered) {
     g.fillRect(-1, -119, 2, i % 5 ? 7 : 16)
    } else {
     g.fillRect(-2, -118, 4, i % 5 ? 7 : 19)
    }
    g.rotate(Math.PI / 30)
   }
   if (numbered) {
    g.font = 'bold 21px Arial'
    g.textAlign = 'center'
    for (let i = 1; i <= 12; i++) {
     g.fillText(String(i), 87 * Math.sin(i * Math.PI / 6), 7 - 87 * Math.cos(i * Math.PI / 6))
    }
   }
  }, { anisotropy: 4 })
  const mat = materials.standard(0xffffff, .65)
  mat.map = map
  dialCache.set(style, mat)
 }
 return dialCache.get(style)
}

export class WallClock {
 static mount(section, {
  x,
  y,
  z,
  yaw = 0,
  radius = .151,
  depth = .049,
  faceRadius = .144,
  style = 'numbered',
  rimColor = 0x171719
 }) {
  const { materials, group } = section
  const clock = new T.Group()
  clock.name = 'wall-clock'
  clock.userData.dynamic = true
  clock.position.set(x, y, z)
  clock.rotation.y = yaw

  const markDynamic = obj => {
   obj.userData.dynamic = true
   return obj
  }

  const rim = markDynamic(new T.Mesh(
   new T.CylinderGeometry(radius, radius, depth, 36),
   materials.standard(rimColor, .42)
  ))
  rim.rotation.x = Math.PI / 2
  clock.add(rim)

  const faceZ = depth / 2 + .0015
  const face = markDynamic(new T.Mesh(
   new T.CircleGeometry(faceRadius, 36),
   getDialMaterial(materials, style)
  ))
  face.position.z = faceZ
  clock.add(face)

  const handWhite = materials.standard(0xfafaf8, .35)
  const handRed = materials.standard(0xeb5545, .35)

  const addHand = (name, width, length, tail, zOffset, material) => {
   const pivot = new T.Group()
   pivot.name = name
   pivot.userData.dynamic = true
   pivot.position.z = faceZ + zOffset
   const total = length + tail
   const bar = markDynamic(new T.Mesh(new T.BoxGeometry(width, total, .0018), material))
   bar.position.y = (length - tail) / 2
   pivot.add(bar)
   clock.add(pivot)
   return pivot
  }

  const s = faceRadius
  addHand('clock-hour', s * .078, s * .55, s * .10, .0025, handWhite)
  addHand('clock-minute', s * .052, s * .80, s * .12, .0050, handWhite)
  addHand('clock-second', s * .022, s * .87, s * .18, .0075, handRed)

  const cap = markDynamic(new T.Mesh(new T.CylinderGeometry(s * .058, s * .058, .01, 16), handRed))
  cap.rotation.x = Math.PI / 2
  cap.position.z = faceZ + .005
  clock.add(cap)

  group.add(clock)
  return clock
 }
}

export class ClockManager {
 constructor() {
  this.clocks = []
 }

 bind(roots) {
  this.clocks.length = 0
  for (const root of roots) {
   root.traverse(obj => {
    if (obj.name !== 'wall-clock') return
    const hour = obj.getObjectByName('clock-hour')
    const minute = obj.getObjectByName('clock-minute')
    const second = obj.getObjectByName('clock-second')
    if (hour && minute && second) {
     this.clocks.push({ group: obj, hour, minute, second })
    }
   })
  }
  this.update(new Date())
 }

 update(date = new Date()) {
  if (!this.clocks.length) return
  const seconds = date.getSeconds() + date.getMilliseconds() / 1000
  const minutes = date.getMinutes() + seconds / 60
  const hours = (date.getHours() % 12) + minutes / 60

  const secondAngle = -(seconds / 60) * TAU
  const minuteAngle = -(minutes / 60) * TAU
  const hourAngle = -(hours / 12) * TAU

  for (const clock of this.clocks) {
   clock.hour.rotation.z = hourAngle
   clock.minute.rotation.z = minuteAngle
   clock.second.rotation.z = secondAngle
  }
 }
}
