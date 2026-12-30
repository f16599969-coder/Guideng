import * as T from 'three'
import {group,mesh,box,cylinder,ball,bezel,band,loop,lathe,ring,rod,wire,glow,material,basic,canvasMap,polar,knob,fuse,dynamic} from './workshop.js'
import {weld} from './batch.js'
import {TAU,prng,clamp} from './mechanism.js'

// The optical axis is local -Z. Find the segment inside a bounding volume
// and integrate in-scattered light along the viewing ray. Opacity falls
// smoothly across both axes; there are no front/back surfaces in the beam.
const vs=`
varying vec3 eye,local;
void main(){
 eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
 local=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fs=`
uniform float a,t,range,density;
uniform sampler2D air;
varying vec3 eye,local;
void main(){
 vec3 rd=normalize(local-eye);
 vec3 inv=1./(rd+vec3(.0000011));
 vec3 b=(vec3(-.457,-.457,-2.512)*range-eye)*inv;
 vec3 e=(vec3(.457,.457,-.011)*range-eye)*inv;
 vec3 nearT=min(e,b),farT=max(e,b);
 float n=max(max(nearT.x,nearT.y),max(0.,nearT.z));
 float f=min(min(farT.x,farT.y),farT.z);
 float dt=max(f-n,0.)/(16.*range);
 vec3 p=(eye+rd*n)/range+rd*dt*.5;
 float mist=0.;
 for(int j=0;j<16;j++){
   float d=-p.z;
   float gate=smoothstep(.132,.293,d)*(1.-smoothstep(1.859,2.502,d));
   vec2 uv=p.xy/vec2(.048+.098*d,.104+.057*d);
   float r2=dot(uv,uv);
   float m=texture2D(air,.361*p.xz+.351*p.y+vec2(t*.0079,.033*t)).b;
   float fresnel=.86+.14*cos(27.*uv.x);
   float falloff=exp(-2.029*r2)*(.97+.58*exp(-6.*r2)*fresnel);
   mist+=gate*falloff*(.74+.41*m)/(1.+d*d*.286);
   p+=rd*dt;
 }
 float phase=.74+.54*pow(max(0.,rd.z),4.);
 float opticalDepth=mist*dt*density;
 vec3 tinter=vec3(1.,.651,.247)*(1.-exp(-opticalDepth))*phase;
 gl_FragColor=vec4(tinter,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export function shaft(parent,noise,{incline=-.61,range=1,density=2.53}={}){
 const o=group(parent)
 o.rotation.x=incline
 const geometry=new T.BoxGeometry(.914,.914,2.501)
 geometry.translate(0,0,-1.2615);geometry.scale(range,range,range)
 const cone=mesh(o,geometry,new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{a:{value:.71},t:{value:0},range:{value:range},air:{value:noise},density:{value:density}},
  vertexShader:vs,fragmentShader:fs
 }))
 cone.userData.dynamic=true;cone.renderOrder=3
 return cone
}
function stone(){
 const r=prng(43492)
 const map=canvasMap(1024,768,(c,w,h)=>{
   c.fillStyle='#dbcbae';c.fillRect(0,0,w,h)
   for(let i=0;i<5;i++){
     if(i%2){c.fillStyle='#a63827';c.fillRect(0,i*h/5,w,h/5)}
   }
   // Bond lines, chipped paint, water staining under the gallery.
   const rows=20
   for(let y=0;y<rows;y++){
    const a=y*h/rows,step=w/14
    for(let x=-1;x<=14;x++){
     const b=step*(x+(y%2)*.5)
     c.strokeStyle='rgba(56,32,21,.24)';c.lineWidth=2
     c.strokeRect(b,a,step,h/rows)
     c.fillStyle=r()>.5?'rgba(255,231,187,.06)':'rgba(27,16,8,.07)'
     c.fillRect(b+1,a+1,step-2,h/rows-2)
    }
   }
   for(let i=0;i<650;i++){
    const x=r()*w,y=r()**4*h
    const grd=c.createLinearGradient(x,y,x,y+170)
    grd.addColorStop(0,'rgba(55,25,3,.12)');grd.addColorStop(1,'rgba(66,35,13,0)')
    c.fillStyle=grd;c.fillRect(x,y,r()**2*16,183)
   }
   for(let i=0;i<68000;i++){
    const x=r()*w,y=r()*h
    c.fillStyle=i%3?'rgba(33,22,11,.196)':'rgba(255,231,193,.33)'
    c.fillRect(x,y,.5+r()**4*5,.6+r()**3*2.6)
   }
   const grad=c.createLinearGradient(0,0,0,h)
   grad.addColorStop(0,'rgba(35,26,16,.83)');grad.addColorStop(.17,'rgba(86,51,34,.03)')
   grad.addColorStop(.82,'rgba(50,37,20,.01)');grad.addColorStop(1,'rgba(49,39,21,.72)')
   c.fillStyle=grad;c.fillRect(0,0,w,h)
 })
 return material(0xffffff,.72,.015,{map})
}
function cab(q,M){
 const g=group(q,0,1.208,0)
 bezel(g,M.black,.357,.043,-.031,0,0,.009,52)
 bezel(g,M.old,.349,.027,0,0,0,.008,52)
 loop(g,M.brass,.327,.011,.162,0,0,64)
 loop(g,M.iron,.329,.008,.093,0,0,64)
 for(let i=0;i<16;i++){
  const a=i*TAU/16,[x,z]=polar(.329,a)
  cylinder(g,M.iron,.008,.165,x,.083,z,7)
  ball(g,M.old,.013,x,.165,z,6)
  if(!(i%2)){
    const [u,v]=polar(.195,a)
    rod(g,M.dark,[x,-.056,z],[u,-.183,v],.017,6)
    cylinder(g,M.iron,.012,.469,u,.245,v,7)
    cylinder(g,M.old,.018,.051,u,.036,v,8)
  }
 }
 bezel(g,M.black,.218,.045,.039,0,0,.009,48)
 cylinder(g,M.black,.246,.061,0,.462,0,48)
 lathe(g,M.enamel,[[.28,.471],[.28,.499],[.256,.512],[.237,.53],[.204,.584],[.164,.62],[.125,.641],[.077,.661],[.066,.678],[.015,.693]],0,54)
 for(let i=0;i<12;i++){
   const a=i*TAU/12
   const profile=[[.278,.497],[.243,.531],[.2,.591],[.127,.646],[.075,.664]]
   wire(g,M.old,profile.map(([d,y])=>[Math.sin(a)*d,y,-Math.cos(a)*d]),.005,9,5)
 }
 loop(g,M.old,.275,.012,.489,0,0,62)
 ball(g,M.pale,.048,0,.71,0);cylinder(g,M.old,.008,.257,0,.79,0,8)
 ball(g,M.pale,.013,0,.927,0,7)
 // Polygonal storm panes. Slender diagonal iron stays across each pane.
 const glass=mesh(g,new T.CylinderGeometry(.197,.197,.401,8,1,true),M.glass,0,.236,0)
 glass.userData.dynamic=true
 for(let i=0;i<8;i++){
  const a=i*TAU/8,[x,z]=polar(.201,a),[u,v]=polar(.201,a+TAU/8)
  rod(g,M.dark,[x,.049,z],[u,.442,v],.0037,4)
 }
 return g
}
export function tower(g,M){
 const q=group(g)
 cylinder(q,M.iron,.373,.132,0,.059,0,44,.41)
 loop(q,M.dark,.374,.012,.122,0,0,52)
 cylinder(q,stone(),.182,1.025,0,.627,0,60,.295)
 bezel(q,M.dark,.294,.048,.14,0,0,.007,48)
 for(let i=0;i<4;i++)loop(q,M.bone,.187+.022*i,.005,.969-i*.191,0,0,44)
 lathe(q,M.iron,[[.178,1.034],[.21,1.047],[.213,1.059],[.202,1.067],[.208,1.106],[.265,1.139],[.32,1.155],[.336,1.177]],0,54)
 const door=group(q,0,.264,.279)
 box(door,M.dark,.151,.241,.052,0,0,0,.011)
 knob(door,M.dark,.075,.052,0,.114,0,20)
 box(door,M.enamel,.113,.223,.031,0,-.009,.021,.007)
 knob(door,M.old,.052,.029,0,.112,.02,20)
 knob(door,M.light,.036,.031,0,.112,.021,20)
 box(door,M.black,.008,.074,.01,0,.112,.037,0)
 box(door,M.black,.074,.008,.01,0,.112,.037,0)
 for(let x=-2;x<=2;x++)box(door,M.black,.002,.213,.005,x*.022,-.012,.037,0)
 ball(door,M.brass,.011,-.04,-.014,.045,8)
 for(let i=0;i<4;i++)box(door,M.bone,.23,.032,.058,0,-.128-.026*i,.061+.043*i,.005)
 for(let j=0;j<5;j++){
   const a=1.488+j*1.799,y=.331+.158*j,r=.298-(y-.128)*.11,[x,z]=polar(r,a)
   const h=group(q,x,y,z);h.rotation.y=Math.PI-a;h.rotateX(-.113)
   box(h,M.dark,.074,.132,.027,0,0,0,.008)
   box(h,M.light,.053,.094,.015,0,0,.012,.006)
   box(h,M.black,.007,.105,.008,0,0,.019,0)
   box(h,M.black,.059,.009,.008,0,.01,.019,0)
   box(h,M.bone,.096,.017,.043,0,-.069,0,.003)
 }
 const gallery=cab(q,M)
 const lens=group(q,0,1.445,0)
 const optics=group(lens)
 const rings=[]
 for(let i=-5;i<=5;i++){
  const d=.115-.00094*i*i
  rings.push([d-.013,i*.027-.013],[d+.009,i*.027],[d+.006,i*.027+.007],[d-.013,i*.027+.013])
 }
 const prisms=lathe(optics,M.glass,rings,0,42)
 prisms.userData.dynamic=true
 for(let i of [-1,1]){
  cylinder(optics,M.brass,.104,.022,0,i*.152,0,32)
  loop(optics,M.old,.118,.008,i*.143,0,0,32)
  cylinder(optics,M.old,.008,.311,i*.128,0,0,6)
 }
 const bulb=dynamic(ball(lens,M.light,.085));bulb.scale.y=1.45
 const light=new T.PointLight(0xffc065,.41,3.1,2);lens.add(light)
 const haze=glow(lens,0,0,0,.827,0xffbe52,.75)
 const beam=group(lens)
 beam.add(optics)
 const cone=shaft(beam,M.spectrum)
 const spot=new T.SpotLight(0xffd083,4.83,3.385,.174,.86,2)
 beam.add(spot,spot.target)
 // The model uses a pitched projector below the Fresnel drum, aimed at sea marks.
 spot.position.set(0,-.116,-.246)
 spot.target.position.set(0,-1.351,-1.835)
 weld(q,[beam,bulb])
 weld(beam,[cone])
 return {q,beam,bulb,light,haze,cone,spot}
}
