import * as T from 'three'
import { floatToHalf } from './radianceCompute.js'

const VERTEX_SHADER = `
precision highp float;
in vec3 position;
void main() {
 gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

const DIRECT_LIGHT_FRAGMENT = `
precision highp float;
precision highp int;
precision highp sampler3D;

uniform sampler3D uVoxel;
uniform vec3 uSize;
uniform vec3 uSunDir;
uniform int uSlice;

out vec4 fragColor;

void main() {
 ivec3 p = ivec3(int(gl_FragCoord.x), int(gl_FragCoord.y), uSlice);
 vec4 v = texelFetch(uVoxel, p, 0);
 if (v.a < 0.5) {
  fragColor = vec4(0.0);
  return;
 }
 if (v.a > 1.5) {
  fragColor = vec4(v.rgb * 2.4, 2.0);
  return;
 }
 vec3 pos = vec3(p) + 0.5;
 bool sunny = true;
 for (int k = 0; k < 95; k++) {
  pos += uSunDir;
  if (pos.x < 0.0 || pos.y < 0.0 || pos.z < 0.0 || pos.x >= uSize.x || pos.y >= uSize.y || pos.z >= uSize.z) {
   break;
  }
  if (texelFetch(uVoxel, ivec3(pos), 0).a > 0.5) {
   sunny = false;
   break;
  }
 }
 vec3 mult = sunny ? vec3(6.0, 4.7, 3.4) : vec3(0.32);
 fragColor = vec4(v.rgb * mult, 1.0);
}
`

const GATHER_FRAGMENT = `
precision highp float;
precision highp int;
precision highp sampler3D;

uniform sampler3D uLit;
uniform vec3 uSize;
uniform vec3 uRays[48];
uniform int uSlice;

out vec4 fragColor;

void main() {
 ivec3 p = ivec3(int(gl_FragCoord.x), int(gl_FragCoord.y), uSlice);
 if (texelFetch(uLit, p, 0).a > 0.5) {
  fragColor = vec4(0.0);
  return;
 }
 vec3 origin = vec3(p) + 0.5;
 vec3 sum = vec3(0.0);
 for (int i = 0; i < 48; i++) {
  vec3 dir = uRays[i];
  vec3 pos = origin;
  vec3 contrib = vec3(3.5, 4.6, 6.0);
  for (int k = 0; k < 95; k++) {
   pos += dir;
   if (pos.x < 0.0 || pos.y < 0.0 || pos.z < 0.0 || pos.x >= uSize.x || pos.y >= uSize.y || pos.z >= uSize.z) {
    break;
   }
   vec4 sampleVal = texelFetch(uLit, ivec3(pos), 0);
   if (sampleVal.a > 0.5) {
    contrib = sampleVal.rgb;
    break;
   }
  }
  sum += contrib;
 }
 fragColor = vec4(sum / 48.0, 1.0);
}
`

const BLUR_FRAGMENT = `
precision highp float;
precision highp int;
precision highp sampler3D;

uniform sampler3D uField;
uniform vec3 uSize;
uniform int uSlice;

out vec4 fragColor;

void main() {
 ivec3 sizeI = ivec3(uSize);
 ivec3 p = ivec3(int(gl_FragCoord.x), int(gl_FragCoord.y), uSlice);
 if (p.z == 0 || p.z == sizeI.z - 1) {
  fragColor = texelFetch(uField, p, 0);
  return;
 }
 vec4 c = texelFetch(uField, p, 0) * 3.0
  + texelFetch(uField, ivec3(min(p.x + 1, sizeI.x - 1), p.y, p.z), 0)
  + texelFetch(uField, ivec3(max(p.x - 1, 0), p.y, p.z), 0)
  + texelFetch(uField, ivec3(p.x, min(p.y + 1, sizeI.y - 1), p.z), 0)
  + texelFetch(uField, ivec3(p.x, max(p.y - 1, 0), p.z), 0)
  + texelFetch(uField, ivec3(p.x, p.y, p.z + 1), 0)
  + texelFetch(uField, ivec3(p.x, p.y, p.z - 1), 0);
 fragColor = c / 9.0;
}
`

export class GpuRadianceBaker {
 static isSupported(renderer, { allowSoftware = false } = {}) {
  const gl = renderer?.getContext?.()
  if (!gl || !(gl instanceof WebGL2RenderingContext)) return false
  const hasFloatRT = Boolean(
   gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')
  )
  if (!hasFloatRT) return false
  if (gl.getParameter(gl.MAX_3D_TEXTURE_SIZE) < 271) return false
  if (!allowSoftware) {
   const debug = gl.getExtension('WEBGL_debug_renderer_info')
   const gpuName = debug ? String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) || '') : ''
   if (/swiftshader|llvmpipe|softpipe/i.test(gpuName)) return false
  }
  return true
 }

 static bake(renderer, { W, H, D, solid, light, sunDir }) {
  const N = W * H * D
  const voxelData = new Uint16Array(4 * N)
  for (let i = 0; i < N; i++) {
   const s = solid[i]
   if (!s) continue
   const o = i * 4
   const l = i * 3
   voxelData[o] = floatToHalf(light[l])
   voxelData[o + 1] = floatToHalf(light[l + 1])
   voxelData[o + 2] = floatToHalf(light[l + 2])
   voxelData[o + 3] = floatToHalf(s)
  }

  const voxelTex = new T.Data3DTexture(voxelData, W, H, D)
  voxelTex.type = T.HalfFloatType
  voxelTex.format = T.RGBAFormat
  voxelTex.minFilter = voxelTex.magFilter = T.NearestFilter
  voxelTex.needsUpdate = true

  const makeRT = (filter) => new T.WebGL3DRenderTarget(W, H, D, {
   type: T.HalfFloatType,
   format: T.RGBAFormat,
   minFilter: filter,
   magFilter: filter,
   depthBuffer: false,
   stencilBuffer: false,
   generateMipmaps: false
  })

  const litRT = makeRT(T.NearestFilter)
  const rtA = makeRT(T.LinearFilter)
  const rtB = makeRT(T.LinearFilter)

  const rays = Array.from({ length: 48 }, (_, k) => {
   const y = (k + .5) / 24 - 1
   const r = Math.sqrt(1 - y * y) * .86
   return new T.Vector3(Math.sin(k * 2.4) * r, y * .86, Math.cos(k * 2.4) * r)
  })
  const sizeVec = new T.Vector3(W, H, D)

  const quadGeo = new T.PlaneGeometry(2, 2)
  const quadScene = new T.Scene()
  const quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const quadMesh = new T.Mesh(quadGeo)
  quadMesh.frustumCulled = false
  quadScene.add(quadMesh)

  const directMat = new T.RawShaderMaterial({
   glslVersion: T.GLSL3,
   vertexShader: VERTEX_SHADER,
   fragmentShader: DIRECT_LIGHT_FRAGMENT,
   uniforms: {
    uVoxel: { value: voxelTex },
    uSize: { value: sizeVec },
    uSunDir: { value: new T.Vector3(...sunDir) },
    uSlice: { value: 0 }
   },
   depthTest: false,
   depthWrite: false
  })

  const gatherMat = new T.RawShaderMaterial({
   glslVersion: T.GLSL3,
   vertexShader: VERTEX_SHADER,
   fragmentShader: GATHER_FRAGMENT,
   uniforms: {
    uLit: { value: litRT.texture },
    uSize: { value: sizeVec },
    uRays: { value: rays },
    uSlice: { value: 0 }
   },
   depthTest: false,
   depthWrite: false
  })

  const blurMat = new T.RawShaderMaterial({
   glslVersion: T.GLSL3,
   vertexShader: VERTEX_SHADER,
   fragmentShader: BLUR_FRAGMENT,
   uniforms: {
    uField: { value: rtA.texture },
    uSize: { value: sizeVec },
    uSlice: { value: 0 }
   },
   depthTest: false,
   depthWrite: false
  })

  const prevTarget = renderer.getRenderTarget()
  const prevAutoClear = renderer.autoClear
  renderer.autoClear = false

  const runPass = (material, target) => {
   quadMesh.material = material
   for (let z = 0; z < D; z++) {
    material.uniforms.uSlice.value = z
    renderer.setRenderTarget(target, z)
    renderer.render(quadScene, quadCam)
   }
  }

  // Pass 1: direct sun visibility + emissive voxels
  runPass(directMat, litRT)
  // Pass 2: 48-ray spherical diffuse bounce gather
  runPass(gatherMat, rtA)
  // Pass 3: 3x 3D box blur ping-pong (rtA -> rtB -> rtA -> rtB)
  let src = rtA, dst = rtB
  for (let step = 0; step < 3; step++) {
   blurMat.uniforms.uField.value = src.texture
   runPass(blurMat, dst)
   const tmp = src; src = dst; dst = tmp
  }
  const finalRT = src // rtB after 3 passes

  renderer.setRenderTarget(prevTarget)
  renderer.autoClear = prevAutoClear

  // Release temporary GPU buffers; finalRT stays alive for the scene's 3D bounce texture.
  voxelTex.dispose()
  litRT.dispose()
  dst.dispose()
  quadGeo.dispose()
  directMat.dispose()
  gatherMat.dispose()
  blurMat.dispose()

  return finalRT
 }
}
