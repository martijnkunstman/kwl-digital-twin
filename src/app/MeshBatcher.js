import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Merge opaque geometry by material in each group to limit draw calls.
export class MeshBatcher {
 constructor(scene, floorPlan) {
  this.scene = scene
  this.floorPlan = floorPlan
  this.rooms = []
 }

 batchGroup(group) {
  const parts = [group]
  if (group.userData.room !== undefined) {
   const spec = this.floorPlan.room(group.userData.room)
   this.rooms.push({
    parts,
    spec,
    bounds: spec.bounds,
    front: spec.portalFront(),
    size: spec.portalSize()
   })
  }

  const batches = new Map()
  group.traverse(o => {
   if (!o.isMesh) return
   o.receiveShadow = true
   o.castShadow = !o.material.transparent
   if (o.material.transparent || o.isInstancedMesh || o.userData.dynamic) return
   const m = o.material
   const key = m.map || m.emissive?.getHex() || !m.isMeshStandardMaterial
    ? m
    : [m.color.getHex(), m.roughness, m.metalness, m.side].join('/')
   if (!batches.has(key)) batches.set(key, [m, []])
   batches.get(key)[1].push(o)
  })

  for (const [material, list] of batches.values()) {
   if (list.length < 2) continue
   const geo = mergeGeometries(list.map(o => {
    const b = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    return b.applyMatrix4(o.matrixWorld)
   }))
   if (!geo) continue
   list.forEach(o => o.removeFromParent())
   const mesh = new T.Mesh(geo, material)
   mesh.castShadow = mesh.receiveShadow = true
   mesh.userData.level = group.userData.level
   this.scene.add(mesh)
   parts.push(mesh)
  }
 }
}
