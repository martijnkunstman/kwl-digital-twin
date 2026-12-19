import { FloorPlanOverlay } from './ui/FloorPlanOverlay.js'

export { FloorPlanOverlay }

export function liveMap(image) {
 const overlay = new FloorPlanOverlay(image)
 const update = (x, z, base, yaw) => overlay.update(x, z, base, yaw)
 update.overlay = overlay
 return update
}
