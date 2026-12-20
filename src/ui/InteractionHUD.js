import { floorPlan, FLOOR_SPLIT_Y } from '../building/FloorPlan.js'

export class InteractionHUD {
 constructor(fittings, canvas) {
  this.fittings = fittings
  this.canvas = canvas
  this.selectedDoor = null

  this.bar = document.createElement('div')
  this.bar.id = 'actions'
  this.bar.innerHTML = '<button hidden><kbd>E</kbd><span></span></button><button hidden><kbd>F</kbd><span></span></button>'
  document.body.append(this.bar)
  ;[this.doorButton, this.wallButton] = this.bar.children

  this._onDoorClick = () => this.useDoor()
  this._onWallClick = () => this.useWall()
  this._preventFocus = e => e.preventDefault()
  this._onKeyDown = e => {
   if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
   if (e.code === 'KeyE') this.useDoor()
   if (e.code === 'KeyF') this.useWall()
  }
  this._onMouseDown = e => {
   if (e.button === 0 && document.pointerLockElement === this.canvas) {
    if (this.selectedDoor) this.useDoor()
    else this.useWall()
   }
  }

  this.doorButton.addEventListener('click', this._onDoorClick)
  this.wallButton.addEventListener('click', this._onWallClick)
  for (const button of this.bar.children) button.addEventListener('mousedown', this._preventFocus)
  addEventListener('keydown', this._onKeyDown)
  canvas.addEventListener('mousedown', this._onMouseDown)
 }

 useDoor() {
  this.selectedDoor?.toggle()
 }

 useWall() {
  if (!this.wallButton.hidden) this.fittings.wall.toggle()
 }

 _setButtonLabel(button, value) {
  button.hidden = !value
  if (button.lastChild.textContent !== value) button.lastChild.textContent = value
 }

 update(player, yaw) {
  this.selectedDoor = this.fittings.findNearestDoor(player, yaw)
  this._setButtonLabel(this.doorButton, this.selectedDoor ? this.selectedDoor.getPrompt() : '')
  const onSecondFloor = player.base > FLOOR_SPLIT_Y
  const inside = onSecondFloor && floorPlan.isInDoubleClassroom(player.x, player.z)
  this._setButtonLabel(this.wallButton, inside ? this.fittings.wall.getPrompt() : '')
 }

 dispose() {
  this.doorButton.removeEventListener('click', this._onDoorClick)
  this.wallButton.removeEventListener('click', this._onWallClick)
  for (const button of this.bar.children) button.removeEventListener('mousedown', this._preventFocus)
  removeEventListener('keydown', this._onKeyDown)
  this.canvas.removeEventListener('mousedown', this._onMouseDown)
  this.bar.remove()
 }
}
