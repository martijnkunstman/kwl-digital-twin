import * as T from 'three'
import { RoomBuilder } from '../core/RoomBuilder.js'

export class ElectricalCabinet extends RoomBuilder {
 build() {
  const x = 11.48
  const m = this.mat(0xe2e1de, .24)
  this.box(x, 1.076, 1.244, 1.11, 2.13, .052, 0x67696a)
  for (const dir of [-1, 1]) {
   const u = x + dir * .274
   this.box(u, 1.076, 1.211, .545, 2.122, .026, m)
   for (const y of [.29, 1.05, 1.88]) this.box(u + dir * .263, y, 1.192, .023, .095, .019, 0xb7b6b3)
  }
  this.box(x + .051, 1.09, 1.183, .025, .048, .024, 0x817e78)

  const map = this.materials.canvasTexture(256, 256, c => {
   c.lineWidth = 15
   c.lineJoin = 'round'
   c.strokeStyle = '#171715'
   c.fillStyle = '#ffb831'
   c.beginPath()
   c.moveTo(128, 18)
   c.lineTo(244, 227)
   c.lineTo(12, 227)
   c.closePath()
   c.fill()
   c.stroke()
   c.fillStyle = '#161514'
   c.fill(new Path2D('M130 67 L154 67 L120 136 L146 127 L128 187 L138 184 L120 205 L111 180 L120 186 L126 146 L98 158Z'))
  }, { anisotropy: 8 })
  const label = this.mesh(new T.PlaneGeometry(.245, .245), new T.MeshStandardMaterial({ map, alphaTest: .5 }), x + .237, 1.62, 1.197)
  label.rotation.y = Math.PI
 }
}

export function cabinet(section) {
 new ElectricalCabinet(section).build()
}
