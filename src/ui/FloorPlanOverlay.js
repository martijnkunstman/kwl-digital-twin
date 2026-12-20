import { FLOOR_SPLIT_Y } from '../building/FloorPlan.js'

// Display the supplied drawing at the same registration as the plan review.
export class FloorPlanOverlay {
 constructor(image) {
  this.image = image
  this.card = document.createElement('aside')
  this.card.id = 'floorPlan'
  this.card.hidden = true
  this.card.innerHTML = '<header><b></b><span>M &nbsp; Sluiten</span></header><canvas width="1180" height="656"></canvas>'

  this.toggleButton = document.createElement('button')
  this.toggleButton.id = 'mapToggle'
  this.toggleButton.setAttribute('aria-controls', this.card.id)

  this._onToggleClick = () => this.show(this.card.hidden)
  this._onKeyDown = e => {
   if (e.code === 'KeyM' && !e.repeat) this.show(this.card.hidden)
   if (e.code === 'Escape') this.show(false)
  }

  this.toggleButton.addEventListener('click', this._onToggleClick)
  addEventListener('keydown', this._onKeyDown)

  this.show(false)
  document.body.append(this.card, this.toggleButton)
  this.titleEl = this.card.querySelector('b')
  this.ctx = this.card.querySelector('canvas').getContext('2d')
 }

 show(open) {
  this.card.hidden = !open
  this.toggleButton.setAttribute('aria-expanded', String(open))
  this.toggleButton.setAttribute('aria-label', open ? 'Kaart sluiten' : 'Kaart openen')
  const icon = open
   ? 'M5 5L19 19M19 5L5 19'
   : 'M2 5L9 2L15 5L22 2V19L15 22L9 19L2 22ZM9 2V19M15 5V22'
  this.toggleButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icon + '"/></svg>'
 }

 update(x, z, base, yaw) {
  if (this.card.hidden || !this.image.image) return
  const floor = base > FLOOR_SPLIT_Y ? 2 : 1
  this.titleEl.textContent = floor + 'e verdieping'
  const ctx = this.ctx
  ctx.setTransform(2, 0, 0, 2, -1960, -260)
  ctx.drawImage(this.image.image, 0, (1 - floor) * 458.1, 1650, 1022.76)
  ctx.translate(1475 + (x - 27) / .095, 267 + (z + 1.35) / .095)
  ctx.rotate(-yaw)
  ctx.shadowBlur = 6
  ctx.shadowColor = '#21202399'
  ctx.beginPath()
  ctx.moveTo(0, -14)
  ctx.lineTo(9, 9)
  ctx.lineTo(0, 5)
  ctx.lineTo(-9, 9)
  ctx.closePath()
  ctx.lineWidth = 2
  ctx.strokeStyle = 'white'
  ctx.lineJoin = 'round'
  ctx.stroke()
  ctx.fillStyle = '#ed4523'
  ctx.fill()
 }

 dispose() {
  this.toggleButton.removeEventListener('click', this._onToggleClick)
  removeEventListener('keydown', this._onKeyDown)
  this.card.remove()
  this.toggleButton.remove()
 }
}
