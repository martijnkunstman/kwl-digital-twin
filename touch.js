import { TouchInputController } from './ui/TouchInputController.js'

export { TouchInputController }

export function touchInput(canvas, look) {
 return new TouchInputController(canvas, look)
}
