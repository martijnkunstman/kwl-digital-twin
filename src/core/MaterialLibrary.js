import * as T from 'three'
import { SeededRandom } from './SeededRandom.js'

function parseHexColor(hex) {
 const n = parseInt(hex.slice(1), 16)
 return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export class MaterialLibrary {
 constructor() {
  this.cache = new Map()
  this.photos = new Map()
  this.loader = new T.TextureLoader()
 }

 standard(color, roughness = .65) {
  return new T.MeshStandardMaterial({ color, roughness })
 }

 resolve(colorOrMaterial) {
  if (colorOrMaterial?.isMaterial) return colorOrMaterial
  if (!this.cache.has(colorOrMaterial)) {
   this.cache.set(colorOrMaterial, this.standard(colorOrMaterial))
  }
  return this.cache.get(colorOrMaterial)
 }

 clearCache() {
  this.cache.clear()
 }

 canvasTexture(width, height, draw, { anisotropy = 4, repeat = false, srgb = true } = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'), width, height)
  const texture = new T.CanvasTexture(canvas)
  if (srgb) texture.colorSpace = T.SRGBColorSpace
  if (anisotropy) texture.anisotropy = anisotropy
  if (repeat) texture.wrapS = texture.wrapT = T.RepeatWrapping
  return texture
 }

 photo(url, { roughness = .74, anisotropy = 8 } = {}) {
  if (!this.photos.has(url)) {
   const map = this.loader.load(url)
   map.colorSpace = T.SRGBColorSpace
   map.anisotropy = anisotropy
   this.photos.set(url, new T.MeshStandardMaterial({ map, roughness }))
  }
  return this.photos.get(url)
 }

 radialShadowMaterial({
  size = 128,
  stops = [
   [0, 'rgba(9,4,0,.49)'],
   [.6, 'rgba(9,4,0,.2)'],
   [1, 'rgba(9,4,0,0)']
  ],
  opacity = 1
 } = {}) {
  const half = size / 2
  const map = this.canvasTexture(size, size, ctx => {
   const gradient = ctx.createRadialGradient(half, half, 0, half, half, half)
   for (const [offset, color] of stops) gradient.addColorStop(offset, color)
   ctx.fillStyle = gradient
   ctx.fillRect(0, 0, size, size)
  })
  return new T.MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false })
 }

 createSurfacePlacer(color, size, grain, rough, tiles = false) {
  const dim = 1024
  const [baseR, baseG, baseB] = parseHexColor(color)
  const seed = (baseR << 16) ^ (baseG << 8) ^ baseB ^ (tiles ? 1337 : 7919)
  const rng = new SeededRandom(seed || 1)

  const map = this.canvasTexture(dim, dim, ctx => {
   const image = ctx.createImageData(dim, dim)
   const data = image.data
   for (let p = 0; p < data.length; p += 4) {
    data[p] = baseR
    data[p + 1] = baseG
    data[p + 2] = baseB
    data[p + 3] = 255
   }

   // Direct ImageData blending avoids >1M canvas fillRect calls per surface.
   for (const s of [64, 16, 4, 1]) {
    const scale = grain / Math.sqrt(s)
    if (s === 1) {
     for (let p = 0; p < data.length; p += 4) {
      const target = rng.next() < .5 ? 0 : 255
      const a = rng.next() * scale
      const inv = 1 - a
      data[p] = data[p] * inv + target * a
      data[p + 1] = data[p + 1] * inv + target * a
      data[p + 2] = data[p + 2] * inv + target * a
     }
    } else {
     for (let by = 0; by < dim; by += s) {
      for (let bx = 0; bx < dim; bx += s) {
       const target = rng.next() < .5 ? 0 : 255
       const a = rng.next() * scale
       const inv = 1 - a
       const add = target * a
       for (let y = by; y < by + s; y++) {
        let p = (y * dim + bx) * 4
        for (let x = 0; x < s; x++, p += 4) {
         data[p] = data[p] * inv + add
         data[p + 1] = data[p + 1] * inv + add
         data[p + 2] = data[p + 2] * inv + add
        }
       }
      }
     }
    }
   }
   ctx.putImageData(image, 0, 0)

   if (color === '#656364') {
    // Faint cleaning arcs, rubber transfers and fine cuts in the lino.
    for (let i = 0; i < 180; i++) {
     ctx.strokeStyle = i % 3 ? 'rgba(26,23,19,.17)' : 'rgba(242,232,218,.18)'
     ctx.lineWidth = .25 + rng.next() * 1.7
     const x = dim * rng.next(), z = dim * rng.next(), a = rng.next() * 6.28
     ctx.beginPath()
     ctx.arc(x, z, 20 + rng.next() * 210, a, a + .03 + rng.next() * .24)
     ctx.stroke()
    }
   }
   if (tiles) {
    for (let i = 0; i < dim; i += 256) {
     ctx.fillStyle = '#777572'
     ctx.fillRect(i, 0, 2, dim)
     ctx.fillRect(0, i, dim, 2)
     ctx.fillStyle = '#fff'
     ctx.fillRect(i + 2, 0, 4, dim)
     ctx.fillRect(0, i + 2, dim, 4)
    }
   }
  }, { anisotropy: 8, repeat: true })

  const material = this.standard(0xffffff, rough)
  material.map = material.bumpMap = map
  material.bumpScale = .0008

  return (api, x, y, z, w, d) => {
   if (!tiles) material.name = 'floor'
   const mesh = api.box(x, y, z, w, .1, d, material)
   const geo = mesh.geometry = mesh.geometry.clone()
   const uv = geo.attributes.uv
   for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * w / size, uv.getY(i) * d / size)
   }
   return mesh
  }
 }
}
