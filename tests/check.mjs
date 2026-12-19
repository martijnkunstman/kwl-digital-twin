import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:800,height:600}})
const errors=[]
p.on('pageerror',e=>errors.push(String(e)))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await p.goto('http://127.0.0.1:8080/')
const report=await p.evaluate(async()=>{
 const {app,clear,advance,position,viewpoint}=await import('/src/main.js')
 const {floorPlan}=await import('/src/building/FloorPlan.js')
 const elevation=(x,z,y)=>app.collisions.getElevation(x,z,y)
 const seen=new Set(),pending=[[130,0,0]]
 while(pending.length){
 let [x,z,y]=pending.pop()
 if(!clear(x/10,z/10,y))continue
 if(x>333||x< -125||z>158||z< -130)throw Error('Escaped '+[x,z,y])
 y=elevation(x/10,z/10,y)
 const key=x+','+z+','+Math.round(y*10)
 if(seen.has(key))continue
 seen.add(key)
 pending.push([x+1,z,y],[x-1,z,y],[x,z+1,y],[x,z-1,y])
 }
 const missing=[]
 const {doors,upstairsDoors}=floorPlan
 for(const y of [0,32])for(const point of [[-106,0],[28,-34],[92,-34],[156,-25],[285,59],[218,92],[103,91],[65,31],[1,24],[94,32],[220,58],[260,-5],[246,-5],...(y?upstairsDoors:doors).map(([x,z])=>[Math.round(x*10),Math.round(z*10)])])
 if(!seen.has([...point,y].join(',')))missing.push([...point,y])
 // Check the glass, exit boundary and the closed back wall of the lift lobby.
 for(const [x,z] of [[-11.25,0],[10.34,7.1],[-5,.8],[-5,-1.35],[8.25,.8],[10.3,.8]]){
 if(clear(x,z,3.2))throw Error('Expected barrier at '+[x,z])
 }
 for(const x of [19.46,21.84]){
 for(let z=6;z<8.51;z+=.05)if(!clear(x,z,3.2))throw Error('Blocked classroom entrance '+[x,z])
 }
 for(let x=19.46;x<=21.84;x+=.05)if(!clear(x,8.75,3.2))throw Error('Blocked double classroom '+x)
 // Walk through the kitchen link from both sides. Check its lower-floor wall.
 if(clear(14.2,-4.05,0))throw Error('Missing floor one partition')
 viewpoint(12.75,-4.05,-Math.PI/2,0,2)
 for(const dx of [.05,-.05]){
  for(let i=0;i<55;i++)advance(dx,0)
  if(Math.abs(position().x-(dx>0?15.5:12.75))>.01)throw Error('Blocked W202–203 link')
 }
 const east=[[13,-.45,0],[26.19,-.45,0],[26.19,4.27,1.6],[24.61,4.27,1.6],[24.61,-.45,3.2],[13,-.45,3.2]]
 const west=[[-9.91,-.4,0],[-9.91,-5.45,0],[-10.6,-6.5,0],[-10.6,-10.07,0]]
 for(let j=0;j<=96;j++){
 const a=.69+(Math.PI*2-1.38)*j/96
 west.push([-11.2+1.09*Math.sin(a),-11.52+1.09*Math.cos(a),3.2*j/96])}
 west.push([-11.8,-10.07,3.2],[-11.8,-9.3,3.2],[-10.55,-9.3,3.2],[-10.55,-6.5,3.2],[-9.91,-5.45,3.2],[-9.91,-.4,3.2])
 for(const route of [east,west]){
 viewpoint(route[0][0],route[0][1],0,0,1)
 for(const [x,z,y] of [...route,...route.reverse()]){
 const start=position(),dx=x-start.x,dz=z-start.z,n=Math.ceil(Math.hypot(dx,dz)/.055)
 for(let i=0;i<n;i++)advance(dx/n,dz/n)
 const end=position()
 if(Math.hypot(end.x-x,end.z-z,end.base-y)>.01)throw Error('Blocked at '+JSON.stringify(end)+' approaching '+[x,z,y])
 }
 }
 return {reachable:seen.size,missing,roundTrips:2}
})
await p.keyboard.press('m')
await p.waitForTimeout(300)
await p.screenshot({path:'/tmp/live.jpg'})
console.log(report)
assert.deepEqual(report.missing,[])
assert.deepEqual(errors,[])
}finally{await browser.close()}
