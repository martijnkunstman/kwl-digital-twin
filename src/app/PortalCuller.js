import * as T from 'three'
import { FLOOR_HEIGHT, FLOOR_SPLIT_Y } from '../building/FloorPlan.js'

export class PortalCuller {
 constructor({ floorPlan, rooms, lower, upper }) {
  this.floorPlan = floorPlan
  this.rooms = rooms
  this.lower = lower
  this.upper = upper
  this.frustum = new T.Frustum()
  this.viewProjection = new T.Matrix4()
  this.volume = new T.Box3()
  this.portal = new T.Vector3()
 }

 update(camera, x, z, base) {
  camera.updateMatrixWorld()
  this.frustum.setFromProjectionMatrix(
   this.viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  )
  const inShaft = this.floorPlan.isInStairShaft(x, z)
  this.lower.visible = inShaft || base < FLOOR_SPLIT_Y
  this.upper.visible = inShaft || base >= FLOOR_SPLIT_Y

  for (const { parts, upper: above, spec, front, size } of this.rooms) {
   const here = spec.contains(x, z, .1) || (z > 7 && spec.top === 7.1)
   for (const [list, offset] of [[parts, 0], [above, FLOOR_HEIGHT]]) {
    this.portal.copy(front)
    this.portal.y += offset
    const show = here || this.frustum.intersectsBox(this.volume.setFromCenterAndSize(this.portal, size))
    for (const part of list) part.visible = show
   }
  }
 }
}
