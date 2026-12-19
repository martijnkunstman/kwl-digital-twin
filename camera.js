import { ChestCameraRig } from './app/ChestCameraRig.js'

export { ChestCameraRig }

export function mount(camera) {
 const rig = new ChestCameraRig(camera)
 return (dt, time, x, z, vx, vz, yaw, pitch) => rig.update(dt, time, x, z, vx, vz, yaw, pitch, 0)
}
