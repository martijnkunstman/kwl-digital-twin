import { InteractionHUD } from './ui/InteractionHUD.js'

export { InteractionHUD }

export function controls(fittings, canvas) {
 const hud = new InteractionHUD(fittings, canvas)
 const update = (player, yaw) => hud.update(player, yaw)
 update.hud = hud
 return update
}
