import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export class SectionBuilder {
 static unitBox = new T.BoxGeometry()
 static roundedCache = new Map()
 static upAxis = new T.Vector3(0, 1, 0)

 constructor(scene, materials, collisions, { x = 0, z = 0, yaw = 0, level = 0, scaleZ = 1 } = {}) {
  this.T = T
  this.scene = scene
  this.materials = materials
  this.collisions = collisions
  this.x = x
  this.z = z
  this.yaw = yaw
  this.level = level
  this.scaleZ = scaleZ

  this.group = new T.Group()
  this.group.userData.level = level
  this.group.position.set(x, 0, z)
  this.group.rotation.y = yaw
  if (scaleZ !== 1) this.group.scale.z = scaleZ
  scene.add(this.group)

  // Bound helpers preserve destructuring compatibility ({ T, box, mat, group, block }).
  this.mat = (color, roughness = .65) => this.materials.standard(color, roughness)
  this.box = (bx, by, bz, w, h, d, m) => this._addBox(bx, by, bz, w, h, d, m)
  this.block = (bx, bz, w, d) => this._addBlock(bx, bz, w, d)
 }

 child(options = {}) {
  return new SectionBuilder(this.scene, this.materials, this.collisions, options)
 }

 _addBox(x, y, z, w, h, d, material) {
  const mesh = new T.Mesh(SectionBuilder.unitBox, this.materials.resolve(material))
  mesh.position.set(x, y, z)
  mesh.scale.set(w, h, d)
  this.group.add(mesh)
  return mesh
 }

 _addBlock(x, z, w, d) {
  const sz = z * this.scaleZ
  const sd = d * this.scaleZ
  const c = Math.round(Math.cos(this.yaw))
  const s = Math.round(Math.sin(this.yaw))
  const u = this.x + x * c + sz * s
  const v = this.z + sz * c - x * s
  const [bw, bd] = s ? [sd, w] : [w, sd]
  this.collisions.addObstacle(u - bw / 2, u + bw / 2, v - bd / 2, v + bd / 2, this.level)
 }

 mesh(geometry, material, x = 0, y = 0, z = 0, parent = this.group) {
  const object = new T.Mesh(geometry, this.materials.resolve(material))
  object.position.set(x, y, z)
  parent.add(object)
  return object
 }

 softBox(x, y, z, w, h, d, material, radius = .11, segments = 1) {
  const key = `${segments}:${radius}`
  if (!SectionBuilder.roundedCache.has(key)) {
   SectionBuilder.roundedCache.set(key, new RoundedBoxGeometry(1, 1, 1, segments, radius))
  }
  const object = this.box(x, y, z, w, h, d, material)
  object.geometry = SectionBuilder.roundedCache.get(key)
  return object
 }

 roundedBox(x, y, z, w, h, d, radius, material, segments = 2, parent = this.group) {
  return this.mesh(new RoundedBoxGeometry(w, h, d, segments, radius), material, x, y, z, parent)
 }

 cylinder(x, y, z, radiusTop, height, material, radiusBottom = radiusTop, segments = 20, parent = this.group) {
  return this.mesh(new T.CylinderGeometry(radiusTop, radiusBottom, height, segments), material, x, y, z, parent)
 }

 torus(x, y, z, radius, tube, material, radialSegments = 8, tubularSegments = 40, parent = this.group) {
  const object = this.mesh(new T.TorusGeometry(radius, tube, radialSegments, tubularSegments), material, x, y, z, parent)
  object.rotation.x = Math.PI / 2
  return object
 }

 tube(points, radius, material, { tubularSegments, radialSegments = 6, closed = false, parent = this.group } = {}) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), closed)
  const steps = tubularSegments ?? Math.max(4, points.length * 3)
  return this.mesh(new T.TubeGeometry(curve, steps, radius, radialSegments, closed), material, 0, 0, 0, parent)
 }

 rod(a, b, radius, material, segments = 10, parent = this.group) {
  const start = a.isVector3 ? a : new T.Vector3(...a)
  const end = b.isVector3 ? b : new T.Vector3(...b)
  const delta = end.clone().sub(start)
  const center = start.clone().lerp(end, .5)
  const object = this.mesh(new T.CylinderGeometry(radius, radius, delta.length(), segments), material, center.x, center.y, center.z, parent)
  object.quaternion.setFromUnitVectors(SectionBuilder.upAxis, delta.normalize())
  return object
 }

 shadowBlob(x, z, w, d, material, y = .005) {
  const object = this.mesh(new T.PlaneGeometry(w, d), material, x, y, z)
  object.rotation.x = -Math.PI / 2
  object.castShadow = false
  return object
 }
}
