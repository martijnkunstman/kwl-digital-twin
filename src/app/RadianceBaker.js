import * as T from 'three'
import { finish } from '../building/finish.js'

// A low-resolution radiance volume. Voxelize solids, trace sunlight, then
// gather diffuse bounces along a fixed set of spherical directions.
export class RadianceBaker {
 static shaderPatched = false

 constructor({ width = 271, height = 18, depth = 157 } = {}) {
  this.W = width
  this.H = height
  this.D = depth
 }

 bake(scene, sun) {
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
  const trace = (x, y, z, dx, dy, dz) => {
   for (let k = 0; k < 95; k++) {
    x += dx; y += dy; z += dz
    if (x < 0 || y < 0 || z < 0 || x >= W || y >= H || z >= D) return -1
    const j = (x | 0) + (y | 0) * W + (z | 0) * plane
    if (solid[j]) return j
   }
   return -2
  }

  let field = new Float32Array(4 * N)
  for (let i = 0; i < N; i++) {
   if (!solid[i]) continue
   const x = i % W, y = (i / W | 0) % H, z = i / plane | 0
   const sunny = trace(x + .5, y + .5, z + .5, dir.x, dir.y, dir.z) === -1
   for (let c = 0; c < 3; c++) {
    light[3 * i + c] *= solid[i] === 2 ? 2.4 : sunny ? [6, 4.7, 3.4][c] : .32
   }
  }

  const rays = Array.from({ length: 48 }, (_, k) => {
   const y = (k + .5) / 24 - 1
   const r = Math.sqrt(1 - y * y) * .86
   return [Math.sin(k * 2.4) * r, y * .86, Math.cos(k * 2.4) * r]
  })

  for (let i = 0; i < N; i++) {
   if (solid[i]) continue
   const x = i % W + .5, y = (i / W | 0) % H + .5, z = (i / plane | 0) + .5
   for (const [dx, dy, dz] of rays) {
    const j = trace(x, y, z, dx, dy, dz)
    for (let c = 0; c < 3; c++) {
     field[4 * i + c] += (j < 0 ? [3.5, 4.6, 6][c] : light[j * 3 + c]) / 48
    }
   }
   field[i * 4 + 3] = 1
  }

  for (let step = 0; step < 3; step++) {
   const next = field.slice()
   for (let i = plane; i < N - plane; i++) {
    for (let c = 0; c < 4; c++) {
     const j = i * 4 + c, k = plane * 4
     next[j] = (field[j] * 3 + field[j + 4] + field[j - 4] + field[j + 4 * W] + field[j - 4 * W] + field[j + k] + field[j - k]) / 9
    }
   }
   field = next
  }

  const tex = new T.Data3DTexture(new Uint16Array(field.map(v => T.DataUtils.toHalfFloat(v))), W, H, D)
  tex.type = T.HalfFloatType
  tex.minFilter = tex.magFilter = T.LinearFilter
  tex.needsUpdate = true

  if (!RadianceBaker.shaderPatched) {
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

  const onBeforeCompile = s => {
   s.uniforms.bounce = { value: tex }
   s.fragmentShader = '#define BOUNCED\nuniform highp sampler3D bounce;\n' + s.fragmentShader
   finish(s)
  }

  scene.traverse(o => {
   if (o.material?.isMeshStandardMaterial) o.material.onBeforeCompile = onBeforeCompile
  })

  return onBeforeCompile
 }
}
