// Keep the two thumbs independent even when a finger crosses the centre line.
export class TouchInputController {
 constructor(canvas, onLook) {
  this.canvas = canvas
  this.onLook = onLook
  this.forward = 0
  this.right = 0

  this.walkId = null
  this.lookId = null
  this.x0 = 0
  this.y0 = 0
  this.radius = 1
  this.lastX = 0
  this.lastY = 0

  this.ui = document.createElement('div')
  this.ui.id = 'touch'
  this.ui.innerHTML = `
 <div id="stick" role="group" aria-label="Joystick om te lopen">
  <svg viewBox="0 0 120 120" aria-hidden="true">
   <path d="M53 16l7-6 7 6M53 104l7 6 7-6M16 53l-6 7 6 7M104 53l6 7-6 7"/>
  </svg><div></div>
 </div>
 <div id="swipe"><svg viewBox="0 0 40 24" aria-hidden="true">
  <path d="M2 12Q20 -8 38 12Q20 32 2 12Z"/><circle cx="20" cy="12" r="5"/>
 </svg>Veeg om te kijken</div>`
  document.body.append(this.ui)
  this.stick = this.ui.querySelector('#stick')
  this.knob = this.stick.lastElementChild

  if (matchMedia('(any-pointer: coarse)').matches || navigator.maxTouchPoints) this._enable()

  this._onStickDown = e => {
   if (this.walkId !== null) return
   this._start()
   this.walkId = e.pointerId
   this.stick.setPointerCapture(this.walkId)
   const bounds = this.stick.getBoundingClientRect()
   this.x0 = bounds.left + bounds.width / 2
   this.y0 = bounds.top + bounds.height / 2
   this.radius = bounds.width * .32
   this.stick.classList.add('held')
   this._onStickMove(e)
  }
  this._onStickMove = e => {
   if (e.pointerId !== this.walkId) return
   const dx = e.clientX - this.x0
   const dy = e.clientY - this.y0
   const len = Math.hypot(dx, dy)
   const scale = Math.min(1, this.radius / (len || 1))
   this.knob.style.transform = 'translate(' + dx * scale + 'px,' + dy * scale + 'px)'
   const speed = Math.max(0, Math.min(1, (len / this.radius - .10) / .90))
   this.right = dx / (len || 1) * speed
   this.forward = -dy / (len || 1) * speed
  }
  this._onCanvasDown = e => {
   if (e.pointerType === 'mouse' || this.lookId !== null) return
   this._start()
   this.lookId = e.pointerId
   this.lastX = e.clientX
   this.lastY = e.clientY
   this.canvas.setPointerCapture(this.lookId)
  }
  this._onCanvasMove = e => {
   if (e.pointerId !== this.lookId) return
   const gain = 2.2 / Math.max(320, Math.min(innerWidth, innerHeight))
   this.onLook((e.clientX - this.lastX) * gain, (e.clientY - this.lastY) * gain * .82)
   this.lastX = e.clientX
   this.lastY = e.clientY
   this.ui.classList.add('learned')
  }
  this._onRelease = e => this.release(e)
  this._onReset = () => this.release()
  this._preventContextMenu = e => e.preventDefault()

  this.stick.addEventListener('pointerdown', this._onStickDown)
  this.stick.addEventListener('pointermove', this._onStickMove)
  this.canvas.addEventListener('pointerdown', this._onCanvasDown)
  this.canvas.addEventListener('pointermove', this._onCanvasMove)
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) addEventListener(event, this._onRelease)
  for (const event of ['blur', 'resize', 'pagehide']) addEventListener(event, this._onReset)
  document.addEventListener('visibilitychange', this._onReset)
  for (const el of [this.canvas, this.stick]) el.addEventListener('contextmenu', this._preventContextMenu)
 }

 _enable() {
  document.body.classList.add('touch')
 }

 _start() {
  this._enable()
  const hint = document.querySelector('#hint')
  if (hint) hint.style.opacity = 0
 }

 release(e) {
  if (!e || e.pointerId === this.walkId) {
   this.forward = this.right = 0
   this.walkId = null
   this.stick.classList.remove('held')
   this.knob.style.transform = ''
  }
  if (!e || e.pointerId === this.lookId) this.lookId = null
 }

 dispose() {
  this.stick.removeEventListener('pointerdown', this._onStickDown)
  this.stick.removeEventListener('pointermove', this._onStickMove)
  this.canvas.removeEventListener('pointerdown', this._onCanvasDown)
  this.canvas.removeEventListener('pointermove', this._onCanvasMove)
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) removeEventListener(event, this._onRelease)
  for (const event of ['blur', 'resize', 'pagehide']) removeEventListener(event, this._onReset)
  document.removeEventListener('visibilitychange', this._onReset)
  for (const el of [this.canvas, this.stick]) el.removeEventListener('contextmenu', this._preventContextMenu)
  this.ui.remove()
 }
}
