import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {floorPlan,FLOOR_HEIGHT as rise} from './plan.js'
import {MaterialLibrary} from './core/MaterialLibrary.js'
import {SectionBuilder} from './core/SectionBuilder.js'
import {CollisionWorld} from './building/CollisionWorld.js'
import {mainStaircase,spiralStaircase} from './building/Staircase.js'
import {liveMap} from './map.js'
import {wing} from './wing.js'
import {lettering} from './plaques.js'
import {partition} from './doors.js'
import {secondFloor} from './second.js'
import {furnish} from './rooms.js'
import {bake} from './light.js'
import {display} from './display.js'
const scene=new T.Scene(),camera=new T.PerspectiveCamera(68,1,.045,100)
const renderer=new T.WebGLRenderer({powerPreference:'high-performance'})
document.body.append(renderer.domElement)
scene.background=new T.Color(3.2,4.6,6)
const materials=new MaterialLibrary()
const collisions=new CollisionWorld([spiralStaircase,mainStaircase])
const mat=(color,roughness=.65)=>materials.standard(color,roughness)
function section(X=0,Z=0,a=0,level=0){
 return new SectionBuilder(scene,materials,collisions,{x:X,z:Z,yaw:a,level})
}
const tile=materials.createSurfacePlacer('#e0ded7',2.4,.064,.82,true)
const vinyl=materials.createSurfacePlacer('#656364',2,.23,.38)
const carpet=materials.createSurfacePlacer('#a49f97',2,.235,.39)
const lit=new T.MeshBasicMaterial({color:new T.Color(1.67,1.73,1.85)}),white=0xe7e5df,frame=0x57232a
function windows(api,w,z){
 const {box,block}=api
 box(0,.41,z,w,.82,.22,white);box(0,2.77,z,w,.16,.22,white)
 box(0,.83,z+.065,w,.05,.35,0xf6f5ef)
 for(let y of [.88,2.23,2.66])box(0,y,z,w,.062,.12,frame)
 let n=Math.round(w/1.45)
 for(let i=0;i<=n;i++)box((i/n-.5)*w,1.76,z,.081,1.85,.15,frame)
 for(let i=0;i<n;i++){
 let h=.49+.045*Math.sin(i*2+w)
 box(((i+.5)/n-.5)*w,2.69-h/2,z+.09,w/n-.07,h,.016,0xe0dace)
 box(((i+.5)/n-.5)*w,2.69-h,z+.09,w/n-.07,.023,.024,0x948e87)}
 for(let i=-1;i<=1;i++){
 let x=i*w*.31;box(x,.405,z+.187,w*.24,.525,.13,white)
 for(let j=0;j<w*3;j++)box(x+j*.08-w*.12,.405,z+.26,.045,.49,.024,0xd7d5ce)}
 block(0,z,w,.54)
}
function wall(api,x,z,w,d){
 api.box(x,1.425,z,w,2.85,d,white);api.box(x,.055,z,w+.02,.11,d+.02,0x99978f);api.block(x,z,w,d)}
const hall=section(0,0)
secondFloor(section)
wing({hall,section,wall,tile,vinyl,carpet,windows,furnish,partition})
// Posted building plan, in a shallow aluminium display frame
const plan=mat(0xffffff)
plan.map=new T.TextureLoader().load('./Plattegrond VDL KWL3.jpg')
plan.map.colorSpace=T.SRGBColorSpace;plan.map.anisotropy=8
const updateMap=liveMap(plan.map)
hall.box(6.65,1.49,-1.259,.74,.47,.035,0x939597)
hall.box(6.65,1.49,-1.237,.713,.443,.01,plan)
for(const x of [-7,16]){
 const canvas=document.createElement('canvas');canvas.width=360;canvas.height=144
 const c=canvas.getContext('2d')
 c.fillStyle='#00835f';c.fillRect(0,0,360,144);c.fillStyle='#fff'
 c.font='bold 114px Arial';c.fillText('↑',22,106)
 c.font='bold 46px Arial';c.fillText('UIT',207,89)
 hall.box(x,2.59,0,.065,.247,.594,0x423e3e)
 hall.box(x,2.77,0,.039,.18,.05,frame)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 for(const s of [-1,1])hall.box(x+s*.034,2.59,0,.56,.22,.005,new T.MeshBasicMaterial({map,color:new T.Color(3,3,3)})).rotation.y=s*Math.PI/2
}
const shaft=section(50.8,3.6,Math.PI)
mainStaircase.build(shaft)
const escapeStair=section(0,0)
spiralStaircase.build(escapeStair)
const sun=new T.DirectionalLight(0xffebce,11)
sun.target.position.set(8,2,3);sun.position.set(-18,16,-3.5);scene.add(sun,sun.target)
sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-24,right:24,top:23,bottom:-23,near:.1,far:65})
sun.shadow.mapSize.set(4096,4096);sun.shadow.normalBias=.012;sun.shadow.bias=-.00015;sun.shadow.radius=2
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
scene.updateMatrixWorld(true)
bake(scene,sun)
// Merge opaque geometry by material in each room to limit draw calls
const rooms=[]
function batch(g){
 const parts=[g]
 if(g.userData.room!==undefined){
 const spec=floorPlan.room(g.userData.room)
 rooms.push({parts,spec,bounds:spec.bounds,front:spec.portalFront(),size:spec.portalSize()})}
 const batches=new Map()
 g.traverse(o=>{
 if(!o.isMesh)return
 o.receiveShadow=true;o.castShadow=!o.material.transparent
 if(o.material.transparent||o.isInstancedMesh)return
 let m=o.material,key=m.map||m.emissive?.getHex()||!m.isMeshStandardMaterial?m:[m.color.getHex(),m.roughness,m.metalness,m.side].join('/')
 if(!batches.has(key))batches.set(key,[m,[]])
 batches.get(key)[1].push(o)})
 for(let [m,list] of batches.values()){
 if(list.length<2)continue
 let geo=mergeGeometries(list.map(o=>{
 let b=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
 return b.applyMatrix4(o.matrixWorld)}))
 if(!geo)continue
 list.forEach(o=>o.removeFromParent())
 let mesh=new T.Mesh(geo,m);mesh.castShadow=mesh.receiveShadow=true;mesh.userData.level=g.userData.level;scene.add(mesh);parts.push(mesh)}
}
for(const g of [...scene.children])if(g.isGroup&&g!==shaft.group&&g!==escapeStair.group)batch(g)
const lower=new T.Group()
for(const child of [...scene.children])if(child!==shaft.group&&child!==escapeStair.group&&(child.isGroup||child.isMesh))lower.add(child)
const upper=lower.clone()
upper.position.y=rise
// Same structural bays on both levels. Keep room signs specific to each floor.
upper.traverse(o=>{
 if(o.material?.name.startsWith('W1.')){
 const m=lettering(T,o.material.name.replace('W1.','W2.'))
 m.onBeforeCompile=o.material.onBeforeCompile;o.material=m
 }})
for(const r of rooms)r.upper=r.parts.map(p=>upper.children[lower.children.indexOf(p)])
for(const [root,other] of [[lower,2],[upper,1]]){
 for(const child of [...root.children])if(child.userData.level===other)child.removeFromParent()
}
scene.add(lower,upper)
import {hardware} from './hardware.js'
import {controls} from './controls.js'
const finishDoor=plan.onBeforeCompile
export const fittings=hardware(lower,upper,color=>{
 const m=mat(color)
 m.onBeforeCompile=finishDoor
 return m
})
collisions.setFittings(fittings)
const updateControls=controls(fittings,renderer.domElement)
batch(shaft.group)
batch(escapeStair.group)
materials.clearCache()
const outside=section(0,0)
for(let side of [-1,1]){
 let z=side*26
 outside.box(9,-3,z,68,16,5,0xb6876b)
 for(let y=-7;y<5;y+=3.4)for(let x=-22;x<42;x+=2.6){
 outside.box(x,y,z-side*2.51,2.25,2.1,.12,0xe5dfcf)
 outside.box(x,y,z-side*2.6,2.08,1.95,.1,0x718391)
 outside.box(x,y,z-side*2.67,.07,2,.08,white)}
}
outside.box(10,-7,0,100,.1,90,0x858966)
import {garden} from './exterior.js'

for(const m of new Set(outside.group.children.map(o=>o.material))){
 if(m.isMeshStandardMaterial){
 m.emissive.copy(m.color).multiplyScalar(2.4).add(new T.Color(.22,.31,.48))
 }}
outside.group.updateMatrixWorld(true)
batch(outside.group)
garden(outside.group)
const frustum=new T.Frustum(),vp=new T.Matrix4()
scene.add(new T.HemisphereLight(0xfffaff,0xf3e7d8,.84))
import {mount} from "./camera.js"
const move=mount(camera)
const draw=display(renderer,scene,camera)
const params=new URLSearchParams(location.search)
let x=+(params.get('x')??7.12),z=+(params.get('z')??-.28)
let base=collisions.floorBaseY(params.get('floor')==='1'?1:2)
base=collisions.getElevation(x,z,base)
let yaw=+(new URLSearchParams(location.search).get('a')??1.607),pitch=+(params.get('p')??-.085),vx=0,vz=0,last=0,keys={},drag=false
const el=renderer.domElement,hint=document.querySelector('#hint')
import {touchInput} from './touch.js'
function turn(dx,dy){
 yaw-=dx
 pitch=T.MathUtils.clamp(pitch-dy,-1.47,1.47)
}
const stick=touchInput(el,turn)
hint.textContent=document.body.classList.contains('touch')?'Joystick om te lopen':'Klik om rond te kijken · WASD lopen · E deur · F vouwwand · M kaart · Esc muis vrij'
onkeydown=e=>{keys[e.code]=true;hint.style.opacity=0};onkeyup=e=>keys[e.code]=false
onblur=()=>{keys={};drag=false}
el.onpointerdown=e=>{if(e.pointerType==='mouse'){drag=true;hint.style.opacity=0;el.requestPointerLock?.()?.catch(()=>{})}}
onpointerup=e=>{if(e.pointerType==='mouse')drag=false}
onpointermove=e=>{if(e.pointerType==='mouse'&&(document.pointerLockElement||drag))turn(e.movementX*.00235,e.movementY*.00235)}
export function clear(x,z,y=0,r=.21,planning=false){
 return collisions.isClear(x,z,y,r,planning)
}
export function position(){return {x,z,base}}
export function advance(dx,dz){
 if(clear(x+dx,z,base))x+=dx
 if(clear(x,z+dz,base))z+=dz
 base=collisions.getElevation(x,z,base)
}
const volume=new T.Box3(),portal=new T.Vector3()

import {walkers} from './people/index.js?v=2'
let stepPeople
const instructions=hint.textContent
hint.textContent='Personages laden…'
export const peopleReady=walkers(renderer,upper,clear,fittings).then(update=>{stepPeople=update;hint.textContent=instructions})
peopleReady.catch(error=>{
 console.error('Pedestrian loading failed',error)
 hint.style.opacity=1
 hint.textContent='Personages laden mislukt · Ververs om opnieuw te proberen'
})
function frameLoop(ms){
 let dt=Math.min(.05,(ms-last)/1000);last=ms
 yaw+=((+!!keys.ArrowLeft)-(+!!keys.ArrowRight))*dt*1.65
 let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),r=(keys.KeyD?1:0)-(keys.KeyA?1:0)
 f+=stick.forward;r+=stick.right
 let speed=(z< -7.95?1.04:base>0&&base<rise?1.14:keys.ShiftLeft?3.3:1.57)/Math.max(1,Math.hypot(f,r)),k=1-Math.exp(-dt*11)
 vx+=((r*Math.cos(yaw)-f*Math.sin(yaw))*speed-vx)*k
 vz+=((-f*Math.cos(yaw)-r*Math.sin(yaw))*speed-vz)*k
 advance(vx*dt,vz*dt)
 move(dt,ms*.001,x,z,vx,vz,yaw,pitch)
 camera.position.y+=base
 if(!renderer.shadowMap.needsUpdate){
 camera.updateMatrixWorld()
 frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 const inShaft=floorPlan.isInStairShaft(x,z)
 lower.visible=inShaft||base<1.6
 upper.visible=inShaft||base>=1.6
 for(const {parts,upper:above,spec,front,size} of rooms){
 const here=spec.contains(x,z,.1) || (z>7&&spec.top===7.1)
 for(const [list,offset] of [[parts,0],[above,rise]]){
 portal.copy(front);portal.y+=offset
 const show=here||frustum.intersectsBox(volume.setFromCenterAndSize(portal,size))
 for(const part of list)part.visible=show
 }
 }}
 const player=position()
 fittings.update(dt,player,stepPeople?.people??[])
 stepPeople?.(dt,player)
 updateControls(player,yaw)
 draw(dt,base);updateMap(x,z,base,yaw);requestAnimationFrame(frameLoop)}
requestAnimationFrame(frameLoop)
// Named photo-study positions can be visited without rebuilding the light volume.
export function viewpoint(X,Z,A,P=-.085,F=2){
 x=X;z=Z;yaw=A;pitch=P;base=collisions.getElevation(x,z,collisions.floorBaseY(F));vx=vz=0
}
