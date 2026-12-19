// Outlines in a 100-unit cap height, based on the lettering in bordjes.jpg.
const glyphs={
 W:'M0 0H30L52 73L74 0H109L130 73L153 0H182L148 100H113L91 26L70 100H35Z',
 1:'M10 19L48 0H72V100H43V30L10 43Z',
 2:'M1 40C2 -13 91 -14 91 32C91 47 82 54 68 63L47 79H94V100H0V83L52 47C71 34 64 21 47 21Q30 21 29 40Z',
 3:'M2 34C4 -12 96 -11 96 29Q96 44 81 49Q99 53 99 71C99 111 2 113 0 66H28C29 85 71 84 71 69Q71 59 54 59H41V40H54Q68 40 68 31C68 17 32 17 29 34Z',
 4:'M0 59L51 0H87V58H101V79H87V100H59V79H0ZM28 58H59V22Z',
 5:'M6 0H91V21H30L28 38C51 26 97 31 97 65C97 112 4 113 0 69H28C32 85 69 83 69 66C69 49 37 48 28 57H2Z',
 6:'M96 28H68C64 14 29 15 28 44C48 27 99 32 99 67C99 88 80 101 51 101C18 101 0 85 0 51C0 -13 89 -13 96 28ZM29 68C29 86 71 86 71 68C71 49 29 49 29 68Z',
 7:'M0 0H96V20L48 100H15L62 22H0Z',
 8:'M17 49C-13 34 0 -1 49 -1C98 -1 111 34 81 49C114 61 104 101 49 101C-6 101 -16 61 17 49ZM30 30C30 44 68 44 68 30C68 15 30 15 30 30ZM27 69C27 85 71 85 71 69C71 53 27 53 27 69Z',
 0:'M0 50C0 -17 104 -17 104 50C104 117 0 117 0 50ZM28 65L61 21C34 16 22 33 28 65ZM76 35L43 79C70 84 82 67 76 35Z',
 '.':'M0 73H28V100H0Z'
}
export function lettering(T,label){
 const c=document.createElement('canvas')
 c.width=c.height=640
 const p=c.getContext('2d')
 const sheen=p.createRadialGradient(0,0,0,0,0,560)
 sheen.addColorStop(0,'#414145');sheen.addColorStop(.55,'#29292d');sheen.addColorStop(1,'#232326')
 p.fillStyle=sheen;p.fillRect(0,0,640,640)
 p.save()
 p.translate(72,277);p.scale(.91,.91)
 p.fillStyle='#fcfdff'
 for(const [i,x] of [0,186,296,331,442].entries()){
  p.save();p.translate(x,0);p.fill(new Path2D(glyphs[label[i]]),'evenodd');p.restore()
 }
 p.restore()
 let seed=Number(label.at(-1))
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 if(label==='W2.03'){
  for(let i=0;i<1800;i++){
   const x=rand()
   p.fillStyle='rgba(6,5,9,'+(.34*(1-x))+')'
   p.fillRect(83+x*401,429+rand()*14+3*x,rand()*17,rand()*6)
  }
 }
 for(let i=0;i<19000;i++){
  p.fillStyle=i%2?'#ffffff0d':'#00000012'
  p.fillRect(rand()*640,rand()*640,rand()*1.7,rand()*2)
 }
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const m=new T.MeshStandardMaterial({map,roughness:.72})
 m.name=label
 return m
}

let shade
export function plaque(T,box,label,x,y,z,angle=0,width=.21){
 const layer=(u,v,d,size,depth,m)=>{
  const a=Math.sin(angle),b=Math.cos(angle)
  box(x+b*u+a*d,y+v,z-a*u+b*d,size*width/.21,size*width/.21,depth,m).rotation.y=angle
 }
 if(!shade){
  const c=document.createElement('canvas');c.width=c.height=128
  const p=c.getContext('2d')
  p.filter='blur(3px)';p.fillRect(9,9,110,110)
  shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,opacity:.22,depthWrite:false})
 }
 layer(.007,-.007,.0007,.244,.0002,shade)
 layer(0,0,.005,.21,.01,0x262529)
 layer(0,0,.0105,.21,.001,lettering(T,label))
}
