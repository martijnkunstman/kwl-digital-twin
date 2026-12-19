import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:720,height:480}})
p.on('pageerror',e=>console.error(e.message))
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(-300))})
await p.goto('http://127.0.0.1:8080/?floor=2&x=18.41&z=9.56&a=3.78&p=-.125')
await p.evaluate(async()=>{await (await import('/src/main.js')).peopleReady})
const sim=await p.evaluate(async()=>{
 const {clear,position,fittings:h}=await import('/src/main.js')
 const {PedestrianSimulation}=await import('/src/people/PedestrianSimulation.js')
 const player=position(),met=new Set()
 const tick=(n)=>{for(let i=0;i<n;i++)h.update(.05,player,[])}
 const crossing=new PedestrianSimulation(clear,h)
 const visitor=crossing.people[2]
 Object.assign(visitor,{x:20.45,z:8.5,index:3})
 h.wall.toggle()
 for(let i=0;i<180;i++){
  h.update(1/30,player,crossing.people)
  crossing.update(1/30,player)
  if(!clear(visitor.x,visitor.z,3.2))throw Error('Wall hit an NPC')
 }
 if(Math.abs(visitor.x-20.45)<.45)throw Error('Stranded on rail')
 if(!h.wall.closed||h.wall.moving||h.wall.paused)throw Error('partition')
 for(let z=7.21;z<15.54;z+=.025)if(clear(20.45,z,3.2))throw Error('gap '+z)
 for(const d of h.doors){
  d.auto=0;d.goal=0;d.apply(0)
  if(clear(d.x,d.z,d.level===2?3.2:0))throw Error('closed door '+d.label)
 }
 const s=new PedestrianSimulation(clear,h)
 let min=10
 for(let i=0;i<180*30;i++){
  h.update(1/30,player,s.people)
  s.update(1/30,player)
  for(const d of h.doors)if(d.auto>0&&d.t===1)met.add(d.label)
  for(const a of s.people){
   if(!clear(a.x,a.z,3.2))throw Error('clipped '+[a.x,a.z,i])
   for(const b of s.people)if(a!==b)min=Math.min(min,Math.hypot(a.x-b.x,a.z-b.z))
  }
 }
 const result={doors:[...met],min,walkers:s.people.map(p=>[p.visits,p.x,p.z,p.index])}
 for(const d of h.doors){d.goal=1;d.auto=0;d.apply(1)}
 h.wall.toggle();tick(120)
 if(!clear(20.45,8.75,3.2))throw Error('folded')
 h.wall.toggle()
 for(let i=0;i<120;i++)h.wall.update(.05,[{x:20.45,z:10}])
 if(!h.wall.paused||!clear(20.45,10,3.2))throw Error('pause')
 h.wall.toggle();tick(120)
 return result
})
console.log(sim)
const snap=async name=>{
 await p.evaluate(async()=>{for(let j=0;j<2;j++)await new Promise(requestAnimationFrame)})
 await p.screenshot({path:'/tmp/'+name+'.jpg',quality:92})
}
await p.addStyleTag({content:'#hint{display:none}'})
await snap('folded')
await p.locator('#actions button').last().click()
await p.evaluate(async()=>{const {fittings:h}=await import('/src/main.js');h.wall.update(1.6)})
await snap('part')
await p.evaluate(async()=>{(await import('/src/main.js')).fittings.wall.update(5)})
await snap('closed')
await p.keyboard.press('f')
await p.evaluate(async()=>{const m=await import('/src/main.js');if(m.fittings.wall.closed)throw Error('F');m.viewpoint(6.46,-.57,Math.PI,-.095)})
await snap('dooropen')
await p.keyboard.press('e')
await p.evaluate(async()=>{const m=await import('/src/main.js');for(let i=0;i<24;i++)m.fittings.update(.05,m.position(),[]);if(m.clear(6.46,.8,3.2))throw Error('E')})
await snap('doorclosed')
assert.ok(sim.walkers.every(a=>a[0]>=6)&&sim.min>.49&&sim.doors.length>=7)
}finally{await browser.close()}
