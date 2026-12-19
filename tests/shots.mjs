import {chromium} from 'playwright'
const views=[
 [7.12,-.28,1.607],[15.6,-2.16,-.95], [19.46,1.15,-2.035],[6.28,3.78,3.11,-.31],
 [24.67,-.2,3.36,-.67],[24.94,2.15,-.16,.034],[20.15,1.93,-1.9],[26.19,-.22,2.99,.1,1],[-.09,1.84,2.22],[-7.76,-2.36,-.9],[9.46,.01,3.14],[13,-.35,-1.57],[20.85,3.66,3.45],[18.5,9.3,-2.36],[14.5,-2.3,-1.05],[-10.55,-6.8,.18,-.34,1],[-11.78,-9.6,.18,-.51],[-10.12,-.55,.18,-.08],[9.18,-2.66,-.91,-.17],[20.82,4.52,3.16],[9.36,-.63,3.14],[-.9,-.3,1.55],[-9,.05,1.1],[19.63,8.7,-2.12],[13,-4.91,1.6],[19.4,5.55,-.91],[-5.48,-.41,3.1],[-5.68,.37,.11],[-8.26,-.04,1.36],[20.55,9.85,3.12]]
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:800,height:600}})
const errors=[]
p.on('pageerror',e=>errors.push(String(e)))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await p.goto('http://127.0.0.1:8080/')
await p.addStyleTag({content:'#hint{display:none}'})
for(const i of process.argv.slice(2)){
 await p.evaluate(async view=>{
 const {viewpoint}=await import('/src/main.js')
 viewpoint(...view)
 for(let j=0;j<3;j++)await new Promise(requestAnimationFrame)
 },views[i])
 await p.screenshot({path:'/tmp/v'+i+'.jpg',quality:94})
 console.log(i)
 if(errors.length)throw Error(errors.join('\n'))
}
}finally{await b.close()}
