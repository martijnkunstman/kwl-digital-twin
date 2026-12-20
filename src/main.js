import './styles/controls.css'
import { WalkthroughApp } from './app/WalkthroughApp.js'

export { WalkthroughApp }

export const app = new WalkthroughApp()
app.start()

export const fittings = app.fittings
export const giReady = app.giReady
export const peopleReady = app.peopleReady
export const clear = (x, z, y = 0, r = .21, planning = false) => app.clear(x, z, y, r, planning)
export const position = () => app.position()
export const advance = (dx, dz) => app.advance(dx, dz)
export const viewpoint = (x, z, yaw, pitch = -.085, floor = 2) => app.viewpoint(x, z, yaw, pitch, floor)
