import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'

export class PedestrianAvatar {
 constructor({ agent, gltf, parent, shadowTexture, wardrobeColor, scale, widthRatio, idleClipName, phaseOffset }) {
  this.agent = agent
  this.scale = scale
  this.root = new T.Group()
  const model = clone(gltf.scene)
  model.scale.set(scale * widthRatio, scale, scale)
  this.root.add(model)
  parent.add(this.root)

  model.traverse(o => {
   if (!o.isSkinnedMesh) return
   o.frustumCulled = false
   o.receiveShadow = true
   const geo = o.geometry = o.geometry.clone()
   const colors = []
   const index = geo.attributes.skinIndex
   const weight = geo.attributes.skinWeight
   for (let v = 0; v < index.count; v++) {
    let shirt = 0
    for (let k = 0; k < 4; k++) {
     const joint = o.skeleton.bones[index.getComponent(v, k)]
     if (/hips|chest|spine|shoulder|upperarm|forearm/.test(joint.name)) shirt += weight.getComponent(v, k)
    }
    // Keep the bottom of the sweatshirt tinted where the thighs influence it.
    const height = geo.attributes.position.getY(v)
    if (height > -.134 && height < .26 && shirt > .05) shirt = 1
    colors.push(...wardrobeColor.map(c => 1 + (c - 1) * shirt))
   }
   geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
   o.material = o.material.clone()
   o.material.vertexColors = true
   o.material.color.multiplyScalar(1.7)
  })

  this.mixer = new T.AnimationMixer(model)
  const playAction = name => this.mixer.clipAction(T.AnimationClip.findByName(gltf.animations, name)).play()
  this.walk = playAction('walk')
  this.idle = playAction(idleClipName)
  this.walk.time = phaseOffset * .32
  this.idle.time = phaseOffset

  const shade = new T.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false })
  this.feet = ['foot_L', 'foot_R'].map(name => {
   const disk = new T.Mesh(new T.PlaneGeometry(.38, .57), shade)
   disk.rotation.x = -Math.PI / 2
   this.root.add(disk)
   return { bone: model.getObjectByName(name), disk }
  })

  const ambient = new T.Mesh(new T.PlaneGeometry(1.18, 1.32), shade.clone())
  ambient.material.opacity = .6
  ambient.position.y = .007
  ambient.rotation.x = -Math.PI / 2
  this.root.add(ambient)
 }

 sync(dt) {
  const p = this.agent
  this.root.position.set(p.x, 0, p.z)
  this.root.rotation.y = p.heading
  const blend = T.MathUtils.clamp(p.speed / .75, 0, 1)
  this.walk.setEffectiveWeight(blend)
  this.idle.setEffectiveWeight(1 - blend)
  this.walk.timeScale = p.speed / (1.33 * this.scale)
  this.mixer.update(dt)
  for (const { bone, disk } of this.feet) {
   bone.getWorldPosition(disk.position)
   this.root.worldToLocal(disk.position)
   disk.position.y = .011
   disk.position.z += .05
  }
 }
}
