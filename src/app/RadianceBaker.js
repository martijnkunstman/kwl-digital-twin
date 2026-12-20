import * as T from 'three'
import { finish } from '../building/finish.js'
import { computeRadianceVolume, floatToHalf } from './radianceCompute.js'
import { GpuRadianceBaker } from './GpuRadianceBaker.js'

// A low-resolution radiance volume. Uses WebGL 2 GPGPU 3D render targets on
// hardware GPUs (~20-50ms) and falls back to an off-thread Web Worker on
// software renderers or devices without half-float color-buffer extensions.
export class RadianceBaker {
 static shaderPatched = false

 constructor({ width = 271, height = 18, depth = 157 } = {}) {
  this.W = width
  this.H = height
  this.D = depth
  this.worker = null
  this.gpuRenderTarget = null
  this.backend = 'worker'
 }

 _patchShaderChunk() {
  if (RadianceBaker.shaderPatched) return
  RadianceBaker.shaderPatched = true
  T.ShaderChunk.lights_fragment_maps += `
 #if defined(RE_IndirectDiffuse) && defined(BOUNCED)
 vec3 nW=inverseTransformDirection(normal,viewMatrix);
 vec3 wp=(vec4(-vViewPosition,1.)*viewMatrix).xyz;
 wp=cameraPosition+(-vViewPosition)*mat3(viewMatrix);
 wp.y=mod(wp.y+.15,3.2)-.15;
 vec4 gi=texture(bounce,(wp+nW*.22+vec3(19.,.4,14.4))/vec3(54.2,3.6,31.4));
 irradiance+=gi.rgb/max(.32,gi.a)*1.52+vec3(.18);
 #endif`
 }

 _applyToScene(scene, texture) {
  this._patchShaderChunk()
  const onBeforeCompile = s => {
   s.uniforms.bounce = { value: texture }
   s.fragmentShader = '#define BOUNCED\nuniform highp sampler3D bounce;\n' + s.fragmentShader
   finish(s)
  }
  scene.traverse(o => {
   if (o.material?.isMeshStandardMaterial) o.material.onBeforeCompile = onBeforeCompile
  })
  return onBeforeCompile
 }

 bake(scene, sun, renderer = null, { mode = 'auto' } = {}) {
  const { W, H, D } = this
  const N = W * H * D
  const plane = W * H
  const solid = new Uint8Array(N)
  const light = new Float32Array(N * 3)
  const bounds = new T.Box3()

  scene.traverse(o => {
   if (!o.isMesh || o.material.transparent) return
   bounds.setFromObject(o)
   const { min: a, max: b } = bounds
   if ([b.x - a.x, b.y - a.y, b.z - a.z].filter(s => s < .115).length >= 2 && !o.material.isMeshBasicMaterial) return
   for (let z = Math.floor(a.z * 5 + 72); z <= b.z * 5 + 72; z++) {
    for (let y = Math.max(0, Math.floor(a.y * 5 + 2)); y < H && y <= b.y * 5 + 2; y++) {
     for (let x = Math.floor(a.x * 5 + 95); x <= b.x * 5 + 95; x++) {
      const i = x + y * W + z * plane
      solid[i] = o.material.isMeshBasicMaterial ? 2 : 1
      const c = o.material.color
      light.set([c.r, c.g, c.b], 3 * i)
     }
    }
   }
  })

  const dir = sun.position.clone().sub(sun.target.position).normalize()
  const payload = { W, H, D, solid, light, sunDir: [dir.x, dir.y, dir.z] }

  const wantGpu = mode !== 'cpu' && GpuRadianceBaker.isSupported(renderer, { allowSoftware: mode === 'gpu' })
  if (wantGpu) {
   try {
    this.gpuRenderTarget = GpuRadianceBaker.bake(renderer, payload)
    this.backend = 'gpu'
    const texture = this.gpuRenderTarget.texture
    const onBeforeCompile = this._applyToScene(scene, texture)
    return { onBeforeCompile, ready: Promise.resolve(texture), texture, backend: 'gpu' }
   } catch (error) {
    console.warn('GPU radiance baking failed, falling back to Web Worker', error)
    this.gpuRenderTarget?.dispose()
    this.gpuRenderTarget = null
   }
  }

  // Fallback: start with a soft daylight ambient volume so first paint is instant,
  // then compute the full GI volume off-thread in a Web Worker.
  this.backend = 'worker'
  const initial = new Uint16Array(4 * N)
  const ambR = floatToHalf(.42), ambG = floatToHalf(.44), ambB = floatToHalf(.48), one = floatToHalf(1)
  for (let i = 0; i < initial.length; i += 4) {
   initial[i] = ambR
   initial[i + 1] = ambG
   initial[i + 2] = ambB
   initial[i + 3] = one
  }

  const tex = new T.Data3DTexture(initial, W, H, D)
  tex.type = T.HalfFloatType
  tex.minFilter = tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  const onBeforeCompile = this._applyToScene(scene, tex)

  const ready = new Promise(resolve => {
   if (typeof Worker !== 'undefined') {
    const worker = new Worker(new URL('./radiance.worker.js', import.meta.url), { type: 'module' })
    this.worker = worker
    worker.onmessage = ({ data: half }) => {
     tex.image.data = half
     tex.needsUpdate = true
     worker.terminate()
     this.worker = null
     resolve(tex)
    }
    worker.onerror = () => {
     worker.terminate()
     this.worker = null
     resolve(tex)
    }
    worker.postMessage(payload, [solid.buffer, light.buffer])
   } else {
    tex.image.data = computeRadianceVolume(payload)
    tex.needsUpdate = true
    resolve(tex)
   }
  })

  return { onBeforeCompile, ready, texture: tex, backend: 'worker' }
 }

 dispose() {
  if (this.worker) {
   this.worker.terminate()
   this.worker = null
  }
  if (this.gpuRenderTarget) {
   this.gpuRenderTarget.dispose()
   this.gpuRenderTarget = null
  }
 }
}
