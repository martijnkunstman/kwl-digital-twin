import * as T from 'three'
import { SeededRandom } from '../core/SeededRandom.js'
// World-scale finishes stay aligned across separately batched wall panels.
const data = new Uint8Array(512 * 512)
const rng = new SeededRandom(712)
for (let i = 0; i < data.length; i++) {
 rng.next()
 data[i] = rng.seed % 256
}
const grain = new T.DataTexture(data, 512, 512, T.RedFormat)
grain.generateMipmaps=true
grain.minFilter=T.LinearMipmapLinearFilter;grain.magFilter=T.LinearFilter
grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.needsUpdate=true
export function finish(shader){
 shader.uniforms.grit={value:grain}
 shader.fragmentShader='uniform sampler2D grit;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
 #include <normal_fragment_maps>
 vec3 pw=cameraPosition-vViewPosition*mat3(viewMatrix);
 float floorY=floor((pw.y+.15)/3.2)*3.2;pw.y-=floorY;
 vec3 nw=inverseTransformDirection(normal,viewMatrix);
 vec2 planeUV=abs(nw.y)>.7?pw.xz:(abs(nw.z)>.7?pw.xy:pw.zy);
 float stipple=texture2D(grit,planeUV*.52).r-.5;
 float patches=texture2D(grit,planeUV*.009).r-.5;
 float mottling=texture2D(grit,planeUV*.034).r-.5;
 bool ground=abs(pw.y)<.003;
 bool paint=abs(nw.y)<.15 && diffuseColor.g>.48;
 if(ground||paint){
 float variation=stipple*.28+patches*.054+mottling*.09;
 diffuseColor.rgb*=1.+variation*(ground?1.32:.58);
 roughnessFactor=clamp(roughnessFactor+variation,.18,1.);
 normal=normalize(normal+mat3(viewMatrix)*vec3(stipple,mottling,patches)*.035);
 if(paint)diffuseColor.rgb*=.85+.15*smoothstep(.04,.44,pw.y);
 }
 if(nw.y<-.9&&pw.y>2.65)diffuseColor.rgb*=.78;
 if(abs(nw.y)>.8 && diffuseColor.r>diffuseColor.b*1.7 && diffuseColor.g>.14){
 float ring=texture2D(grit,planeUV*vec2(.18,.002)+sin(pw.z*7.)*.00083).r;
 diffuseColor.rgb*=.86+ring*.28;
 }
 `).replace('#include <lights_fragment_maps>',`
 #include <lights_fragment_maps>
 if(pw.x> -11.2 && pw.x<23.8 && abs(pw.z+.275)<1.08){
 // Direct downlight pools and grazing highlights in the polished lino
 float dx=mod(pw.x,3.)-1.5;
 vec3 toBulb=vec3(-dx,2.83-pw.y,-pw.z-.275);
 float fall=dot(toBulb,toBulb);
 irradiance+=vec3(.86,.95,1.04)*max(0.,dot(nw,normalize(toBulb)))/(fall+.32);
 if(ground){
 vec3 ray=reflect(normalize(pw+vec3(0.,floorY,0.)-cameraPosition),nw);
 vec3 hit=pw+ray*2.83/max(.01,ray.y);
 float dist=length(vec2(mod(hit.x,3.)-1.5,hit.z+.275)*vec2(.52,1.));
 if(mod(hit.x,9.)<3.||mod(hit.x,9.)>6.)totalEmissiveRadiance+=vec3(.9,.95,1.)*(.09*exp(-dist*2.)+.14*exp(-dist*11.))*(1.+stipple);
 }}
 if(pw.x>23.84&&pw.x<26.96&&pw.z> -1.26&&pw.z<4.92){
 // The stairwell is enclosed. Replace spill from nearby window probes
 // with diffuse light from the opal wall fixtures.
 vec3 here=pw+vec3(0.,floorY,0.);
 vec3 lamp=vec3(25.4,3.62,4.75);
 vec3 dir=lamp-here;
 float d2=dot(dir,dir);
 irradiance=vec3(.94,.89,.82)+.046*irradiance+vec3(1.,.98,.93)*(.9+2.8*max(0.,dot(nw,normalize(dir))))/(.62+d2);
 for(int j=0;j<2;j++){
 vec3 offset=(j==0?vec3(26.2,2.21,-1.2):vec3(26.2,5.41,-1.2))-here;
 irradiance+=vec3(.93,.88,.79)*(.91+1.93*max(0.,dot(nw,normalize(offset))))/(.53+dot(offset,offset));
 }
 float gleam=max(0.,dot(reflect(normalize(here-cameraPosition),nw),normalize(dir)));
 if(roughnessFactor<.3&&diffuseColor.g<.12) totalEmissiveRadiance+=vec3(.98,.97,1.)*(.74*pow(gleam,24.)+.034*pow(1.-abs(nw.y),3.));
 }else if(abs(pw.z)>1.5&&pw.x> -11.2){
 float edge=max(.1,(pw.z>6.9&&pw.x>7.8?15.75:7.95)-abs(pw.z));
 float sky=max(.08,dot(nw,normalize(vec3(0.,1.68-pw.y,sign(pw.z)*edge))));
 irradiance+=vec3(1.12,2.17,4.6)*sky*exp(-edge*.55);
 }
 `)
}
