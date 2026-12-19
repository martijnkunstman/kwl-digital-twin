import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

const VERTEX_SHADER = `
 varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`

const FRAGMENT_SHADER = `
 uniform sampler2D frame,depth,reflected;uniform mat4 world;
 uniform vec2 size;
 uniform mat4 inv,previous;uniform float exposure,tick;
 varying vec2 v;
 vec3 pos(vec2 p){
 vec4 pt=inv*vec4(p*2.-1.,texture2D(depth,p).x*2.-1.,1.);
 return pt.xyz/pt.w;}
 float rand(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 void main(){
 vec2 d=v-.5;
 float r=dot(d,d);
 vec2 p=.5+d*(.91+.18*r);
 vec2 pp=(floor(p*size)+.5)/size;vec3 a=pos(pp);
 vec3 n=normalize(cross(pos(pp+vec2(1./size.x,0.))-a,pos(pp+vec2(0.,1./size.y))-a));
 vec3 wp=(world*vec4(a,1.)).xyz;
 bool floorHit=abs(wp.y-floor((wp.y+.1)/3.2)*3.2)<.012;
 vec3 refl=vec3(0.);
 float noise=rand(gl_FragCoord.xy),ao=0.;

 float angle=noise*6.28;
 for(int i=0;i<18;i++){
 float f=(float(i)+.5)/18.;
 vec2 dir=vec2(cos(angle),sin(angle))/size;angle+=2.4;
 vec3 delta=pos(pp+dir*(2.+f*f*size.y*.4/max(1.,-a.z)))-a;
 float l=length(delta);
 ao+=max(0.,dot(n,delta)-.003)/(l+.0001)*(1.-smoothstep(.05,.62,l));
 if(floorHit)refl+=texture2D(reflected,vec2(p.x,1.-p.y)+dir*vec2(7.,24.)*f).rgb/18.;

 }
 // Reproject for a short virtual shutter. Limit streaks after tab switches.
 vec4 prior=previous*vec4(wp,1.);
 vec2 travel=clamp(prior.xy/prior.w*.5+.5-p,vec2(-.058),vec2(.058));
 vec2 smear=travel*(.27+.11*d.y);
 vec3 rgb=vec3(0.);
 float softness=.24+r*1.12;
 for(int k=0;k<5;k++)rgb+=textureLod(frame,p+smear*(float(k)+noise)*.2,softness).rgb*.2;
 vec2 fringe=d*r*.0045;
 rgb.rb=mix(rgb.rb,vec2(textureLod(frame,p+fringe,softness).r,textureLod(frame,p-fringe,softness).b),.44);
 rgb*=exp(-ao*.193);
 if(floorHit){
 float gloss=abs(wp.z+.275)<1.08?1.:.64;
 rgb=mix(rgb,refl,gloss*(.032+.13*pow(max(0.,1.-1.53/length(a)),3.)));
 }
 if(wp.z< -9.||wp.z>16.||wp.x< -18.||wp.x>34.5)rgb+=vec3(.04,.065,.115);
 // Lens scatter from progressively wider HDR mip levels
 vec3 halo=vec3(0.);
 for(int k=2;k<8;k++){
 vec3 blur=textureLod(frame,p,float(k)).rgb;
 halo+=max(blur-.57,0.)*.035;
 }
 vec3 veil=textureLod(frame,p,6.).rgb;
 rgb+=halo+veil*.018+vec3(.003,.004,.006);
 rgb*=exposure*(1.-r*.78)*vec3(1.04,1.,.992);
 rgb=mix(rgb,vec3(dot(rgb,vec3(.21,.72,.07))),.081);
 rgb=rgb/(rgb+.48);
 rgb=pow(max(rgb,0.),vec3(.50));
 float sensor=rand(gl_FragCoord.xy+fract(tick*.37)*173.);
 gl_FragColor=vec4(rgb+(sensor-.5)*.045,1.);
 }`

export class PostProcessDisplay {
 constructor(renderer, scene, camera) {
  this.renderer = renderer
  this.scene = scene
  this.camera = camera

  this.rt = new T.WebGLRenderTarget(1, 1, {
   type: T.HalfFloatType,
   depthTexture: new T.DepthTexture(1, 1)
  })
  this.rt.texture.generateMipmaps = true
  this.rt.texture.minFilter = T.LinearMipmapLinearFilter

  this.mirror = camera.clone()
  this.reflection = new T.WebGLRenderTarget(384, 240, { type: T.HalfFloatType })
  this.floors = []
  scene.traverse(o => { if (o.material?.name === 'floor') this.floors.push(o) })

  this.uniforms = {
   previous: { value: new T.Matrix4() },
   exposure: { value: 1 },
   tick: { value: 0 },
   reflected: { value: this.reflection.texture },
   world: { value: camera.matrixWorld },
   frame: { value: this.rt.texture },
   depth: { value: this.rt.depthTexture },
   size: { value: new T.Vector2() },
   inv: { value: camera.projectionMatrixInverse }
  }

  this.quad = new FullScreenQuad(new T.ShaderMaterial({
   uniforms: this.uniforms,
   vertexShader: VERTEX_SHADER,
   fragmentShader: FRAGMENT_SHADER
  }))

  this._onResize = () => this.resize()
  this.resize()
  addEventListener('resize', this._onResize)
 }

 resize() {
  const scale = Math.min(devicePixelRatio, 1.35, Math.sqrt(2350000 / (innerWidth * innerHeight)))
  this.renderer.setPixelRatio(scale)
  this.renderer.setSize(innerWidth, innerHeight)
  this.renderer.getDrawingBufferSize(this.uniforms.size.value)
  this.rt.setSize(...this.uniforms.size.value)
  this.camera.aspect = innerWidth / innerHeight
  this.camera.updateProjectionMatrix()
 }

 render(dt, base) {
  const { camera, renderer, scene, uniforms: u, mirror, reflection, rt, floors, quad } = this
  const pos = camera.position
  let target = pos.x < -11.2 ? 1.06 : Math.abs(pos.z) < 1.4 ? .65 : .88
  target -= .19 * Math.pow(Math.sin(camera.rotation.y) * Math.min(1, -pos.x / 3), 2.) * (pos.x < -11.2 ? 1 : 0)
  u.exposure.value += (target - u.exposure.value) * (1 - Math.exp(-dt * 3.1))
  u.tick.value++
  if (u.tick.value === 1) {
   camera.updateMatrixWorld()
   u.previous.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  }

  renderer.setRenderTarget(rt)
  renderer.render(scene, camera)

  mirror.copy(camera)
  mirror.position.y = 2 * base - camera.position.y
  mirror.rotation.set(-camera.rotation.x, camera.rotation.y, -camera.rotation.z, 'YXZ')
  const visible = floors.filter(o => o.visible)
  visible.forEach(o => o.visible = false)
  renderer.setRenderTarget(reflection)
  renderer.render(scene, mirror)
  visible.forEach(o => o.visible = true)

  renderer.setRenderTarget(null)
  quad.render(renderer)
  u.previous.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
 }

 dispose() {
  removeEventListener('resize', this._onResize)
  this.rt.dispose()
  this.reflection.dispose()
  this.quad.dispose()
 }
}
