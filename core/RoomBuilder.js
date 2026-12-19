import { SeededRandom } from './SeededRandom.js'

export class RoomBuilder {
 constructor(section, seed = 1) {
  this.section = section
  this.T = section.T
  this.group = section.group
  this.materials = section.materials
  this.rng = new SeededRandom(seed)
 }

 rand() {
  return this.rng.next()
 }

 mat(color, roughness = .65) {
  return this.section.mat(color, roughness)
 }

 box(x, y, z, w, h, d, m) {
  return this.section.box(x, y, z, w, h, d, m)
 }

 block(x, z, w, d) {
  return this.section.block(x, z, w, d)
 }

 mesh(geo, m, x = 0, y = 0, z = 0, parent = this.group) {
  return this.section.mesh(geo, m, x, y, z, parent)
 }

 softBox(x, y, z, w, h, d, m, radius = .11, segments = 1) {
  return this.section.softBox(x, y, z, w, h, d, m, radius, segments)
 }

 roundedBox(x, y, z, w, h, d, radius, m, segments = 2, parent = this.group) {
  return this.section.roundedBox(x, y, z, w, h, d, radius, m, segments, parent)
 }

 cylinder(x, y, z, rTop, h, m, rBot = rTop, segments = 20, parent = this.group) {
  return this.section.cylinder(x, y, z, rTop, h, m, rBot, segments, parent)
 }

 torus(x, y, z, r, tube, m, radialSegments = 8, tubularSegments = 40, parent = this.group) {
  return this.section.torus(x, y, z, r, tube, m, radialSegments, tubularSegments, parent)
 }

 tube(points, radius, m, opts = {}) {
  return this.section.tube(points, radius, m, opts)
 }

 rod(a, b, radius, m, segments = 10, parent = this.group) {
  return this.section.rod(a, b, radius, m, segments, parent)
 }

 shadowBlob(x, z, w, d, m, y = .005) {
  return this.section.shadowBlob(x, z, w, d, m, y)
 }
}
