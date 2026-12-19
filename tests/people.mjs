import {chromium} from 'playwright'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:960,height:600}})
p.on('pageerror',console.error)
p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(-600))})
await p.goto('http://127.0.0.1:8080/')
await p.addStyleTag({content:'#hint{display:none}'})
await p.evaluate(async()=>{await (await import('/src/main.js')).peopleReady;await new Promise(requestAnimationFrame)})
await p.screenshot({path:'/tmp/walk.jpg',quality:94})
const report=await p.evaluate(async()=>{
 const {clear,position}=await import('/src/main.js')
 const {PedestrianSimulation}=await import('/src/people/PedestrianSimulation.js')
 const sim=new PedestrianSimulation(clear)
 let min=100,playerMin=100
 for(let i=0;i<60*150;i++){
  sim.update(1/60,position())
  for(const a of sim.people){
   for(const b of sim.people)if(a!==b)min=Math.min(min,Math.hypot(a.x-b.x,a.z-b.z))
   playerMin=Math.min(playerMin,Math.hypot(a.x-position().x,a.z-position().z))
   if(!clear(a.x,a.z,3.2))throw Error('Wall')
  }
 }
 return {min,playerMin,people:sim.people.map(({visits,index,x,z,path})=>({visits,index,x,z,next:path[0]}))}
})
console.log(report)
await p.evaluate(async()=>{(await import('/src/main.js')).viewpoint(-.6,.02,-1.47);await new Promise(requestAnimationFrame)})
await p.screenshot({path:'/tmp/walk2.jpg',quality:94})
if(report.min<.49||report.people.some(p=>p.visits<6))throw Error('Insufficient separation or stalled pedestrian')
}finally{await b.close()}
