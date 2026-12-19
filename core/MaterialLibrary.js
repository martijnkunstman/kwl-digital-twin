import * as T from 'three'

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
  const map = this.canvasTexture(1024, 1024, ctx => {
   ctx.fillStyle = color
   ctx.fillRect(0, 0, 1024, 1024)
   for (const s of [64, 16, 4, 1]) {
    for (let i = 0; i < 1024; i += s) {
     for (let j = 0; j < 1024; j += s) {
      ctx.fillStyle = 'rgba(' + (Math.random() < .5 ? '0,0,0,' : '255,255,255,') + Math.random() * grain / Math.sqrt(s) + ')'
      ctx.fillRect(i, j, s, s)
     }
    }
   }
   if (color === '#656364') {
    // Faint cleaning arcs, rubber transfers and fine cuts in the lino.
    for (let i = 0; i < 180; i++) {
     ctx.strokeStyle = i % 3 ? 'rgba(26,23,19,.17)' : 'rgba(242,232,218,.18)'
     ctx.lineWidth = .25 + Math.random() * 1.7
     const x = 1024 * Math.random(), z = 1024 * Math.random(), a = Math.random() * 6.28
     ctx.beginPath()
     ctx.arc(x, z, 20 + Math.random() * 210, a, a + .03 + Math.random() * .24)
     ctx.stroke()
    }
   }
   if (tiles) {
    for (let i = 0; i < 1024; i += 256) {
     ctx.fillStyle = '#777572'
     ctx.fillRect(i, 0, 2, 1024)
     ctx.fillRect(0, i, 1024, 2)
     ctx.fillStyle = '#fff'
     ctx.fillRect(i + 2, 0, 4, 1024)
     ctx.fillRect(0, i + 2, 1024, 4)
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
