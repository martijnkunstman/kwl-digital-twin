import { PostProcessDisplay } from './app/PostProcessDisplay.js'

export { PostProcessDisplay }

export function display(renderer, scene, camera) {
 const post = new PostProcessDisplay(renderer, scene, camera)
 const draw = (dt, base) => post.render(dt, base)
 draw.display = post
 return draw
}
