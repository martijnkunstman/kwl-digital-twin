// Plan coordinates in metres, +x right and +z down. The main stair anchors
// the drawing. The supplied plan has no dimension lines (about 10.5 px/m
// at a normalised image width of 1650 pixels).
import { floorPlan, FloorPlan, RoomSpec, FLOOR_HEIGHT, FLOOR_SPLIT_Y } from './building/FloorPlan.js'

export { floorPlan, FloorPlan, RoomSpec, FLOOR_HEIGHT, FLOOR_SPLIT_Y }
export const rooms = floorPlan.rooms
export const stair = floorPlan.stair
export const lift = floorPlan.lift
export const wc = floorPlan.wc
export const notch = floorPlan.notch
export const doors = floorPlan.doors
export const outline = floorPlan.outline
export const upstairsDoors = floorPlan.upstairsDoors
