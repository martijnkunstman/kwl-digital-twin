export class InteractiveBarrier {
 toggle() {
  throw new Error('Subclasses must implement toggle()')
 }

 update(_dt, _occupants) {
  throw new Error('Subclasses must implement update(dt, occupants)')
 }

 isBlocked(_x, _z, _y, _radius, _planning = false) {
  return false
 }

 getPrompt() {
  return ''
 }
}
