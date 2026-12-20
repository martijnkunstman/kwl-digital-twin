const _f32 = new Float32Array(1)
const _u32 = new Uint32Array(_f32.buffer)

export function floatToHalf(value) {
 if (!Number.isFinite(value)) return value > 0 ? 0x7bff : 0xfbff
 _f32[0] = value
 const bits = _u32[0]
 const sign = (bits >>> 16) & 0x8000
 const exp = ((bits >>> 23) & 0xff) - 112
 let mant = bits & 0x7fffff
 if (exp <= 0) {
  if (exp < -10) return sign
  mant = (mant | 0x800000) >> (1 - exp)
  return sign | ((mant + 0x1000) >> 13)
 }
 if (exp >= 31) return sign | 0x7bff
 return sign | (exp << 10) | ((mant + 0x1000) >> 13)
}

export function computeRadianceVolume({ W, H, D, solid, light, sunDir }) {
 const N = W * H * D
 const plane = W * H
 const [sdx, sdy, sdz] = sunDir

 const trace = (x, y, z, dx, dy, dz) => {
  for (let k = 0; k < 95; k++) {
   x += dx; y += dy; z += dz
   if (x < 0 || y < 0 || z < 0 || x >= W || y >= H || z >= D) return -1
   const j = (x | 0) + (y | 0) * W + (z | 0) * plane
   if (solid[j]) return j
  }
  return -2
 }

 for (let i = 0; i < N; i++) {
  if (!solid[i]) continue
  const x = i % W
  const y = (i / W | 0) % H
  const z = i / plane | 0
  const sunny = trace(x + .5, y + .5, z + .5, sdx, sdy, sdz) === -1
  const mult = solid[i] === 2 ? 2.4 : sunny ? null : .32
  if (mult !== null) {
   light[3 * i] *= mult
   light[3 * i + 1] *= mult
   light[3 * i + 2] *= mult
  } else {
   light[3 * i] *= 6
   light[3 * i + 1] *= 4.7
   light[3 * i + 2] *= 3.4
  }
 }

 const rays = Array.from({ length: 48 }, (_, k) => {
  const y = (k + .5) / 24 - 1
  const r = Math.sqrt(1 - y * y) * .86
  return [Math.sin(k * 2.4) * r, y * .86, Math.cos(k * 2.4) * r]
 })

 let field = new Float32Array(4 * N)
 const inv48 = 1 / 48
 for (let i = 0; i < N; i++) {
  if (solid[i]) continue
  const x = i % W + .5
  const y = (i / W | 0) % H + .5
  const z = (i / plane | 0) + .5
  let r = 0, g = 0, b = 0
  for (let k = 0; k < 48; k++) {
   const ray = rays[k]
   const j = trace(x, y, z, ray[0], ray[1], ray[2])
   if (j < 0) {
    r += 3.5; g += 4.6; b += 6
   } else {
    const j3 = j * 3
    r += light[j3]; g += light[j3 + 1]; b += light[j3 + 2]
   }
  }
  const o = i * 4
  field[o] = r * inv48
  field[o + 1] = g * inv48
  field[o + 2] = b * inv48
  field[o + 3] = 1
 }

 const stepW = 4 * W
 const stepP = 4 * plane
 const inv9 = 1 / 9
 let next = new Float32Array(4 * N)
 for (let step = 0; step < 3; step++) {
  next.set(field)
  const start = plane * 4
  const end = (N - plane) * 4
  for (let j = start; j < end; j++) {
   next[j] = (
    field[j] * 3 +
    field[j + 4] + field[j - 4] +
    field[j + stepW] + field[j - stepW] +
    field[j + stepP] + field[j - stepP]
   ) * inv9
  }
  const tmp = field
  field = next
  next = tmp
 }

 const half = new Uint16Array(4 * N)
 for (let i = 0; i < half.length; i++) half[i] = floatToHalf(field[i])
 return half
}
