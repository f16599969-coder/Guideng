import * as T from 'three'
import {v,mesh} from './workshop.js'
import {waves} from './buoyancy.js'
import {current} from './shelf-current.js'
import {spindrift} from './shelf-spray.js'
import {cutShelf,shoreRocks} from './shelf-stone.js'
import {buoys} from './sailing.js'
import {TAU,prng,clamp} from './mechanism.js'
const VERT=`
uniform sampler2D basin;
uniform float t;
varying vec3 P;
varying vec2 grad;
varying float crest;
const float PI2=6.283185307;
void wave(vec2 p,vec2 dir,float period,float height,float offset,inout vec3 w){
 float k=PI2/period;
 float q=dot(p,dir)*k-t*sqrt(.67*k)+offset;
 w+=height*vec3(k*dir*cos(q),sin(q));
}
void main(){
 vec2 p=position.xz;
 vec3 w=vec3(0.);
 ${waves}
 float d=length(p);
 float strength=(1.-smoothstep(2.03,2.211,d))*smoothstep(.25,.62,d);
 float h=texture2D(basin,p/4.72+.5).r;
 #if PACKED == 1
  h=(h-128./255.)*.053;
 #endif
 grad=w.xy*strength;
 vec3 q=position+vec3(-.043*grad.x,w.z*strength+h,-.043*grad.y);
 P=(modelMatrix*vec4(q,1.)).xyz;
 crest=w.z;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const FRAG=`
uniform sampler2D bath,mirror,basin,chart;
uniform mat4 reflection;
uniform float power,t,dir,day;
uniform vec4 hull,load,helm;
uniform vec4 floats[4];
uniform vec3 lamp;
varying vec3 P;
varying vec2 grad;
varying float crest;
vec3 fetchWave(vec2 p, float drift) {
 vec3 n=texture2D(bath,p+vec2(.0079,-.0837)*drift).rgb;
 return (n-.5);
}
float cook(vec3 N,vec3 V,vec3 L,float r){
 vec3 H=normalize(L+V);
 float h=max(0.,dot(N,H));
 float d=h*h*(r*r-1.)+1.;
 return min(14.,r*r/(d*d+.000001)*.063)*max(0.,dot(N,L));
}
vec3 lighting(vec3 N,vec3 V,vec3 L,vec3 col,float rough){
 float d2=dot(L,L);
 vec3 light=L*inversesqrt(d2);
 return col*(cook(N,V,light,rough)+.052*max(0.,dot(N,light)))/(1.+d2*.78);
}
void main(){
 vec2 p=P.xz,buv=p/4.72+.5;
 vec2 tx=vec2(1./256.,0.);
 vec4 field=texture2D(basin,buv);
 vec4 coast=texture2D(chart,buv);
 vec2 ripple=vec2(texture2D(basin,buv+tx).r-texture2D(basin,buv-tx).r,texture2D(basin,buv+tx.yx).r-texture2D(basin,buv-tx.yx).r)*27.118;
 #if PACKED == 1
  ripple*=.053;
 #endif
 float radius=length(p);
 vec3 a=fetchWave(p*.352,t*.32);
 vec3 b=fetchWave(mat2(.483,.876,-.876,.483)*p*.531,t*.53);
 vec3 c=fetchWave(mat2(-.87,-.493,.493,-.87)*p*.942,-t*.71);
 vec3 fleck=fetchWave(p*2.867+.159*c.xy,-t*.44);
 vec2 micro=a.rg*.213+b.rg*.173+c.rg*(.089+field.a*.345)+fleck.xy*(.027+.119*field.b);
 vec2 slope=grad+micro+ripple;
 vec2 edgeGradient=vec2(texture2D(chart,buv+tx).g-texture2D(chart,buv-tx).g,texture2D(chart,buv+tx.yx).g-texture2D(chart,buv-tx.yx).g);
 float lip=smoothstep(.796,.979,coast.g);
 slope+=edgeGradient*(.034+lip*.138);
 vec3 N=normalize(vec3(-slope.x,1.,-slope.y)),V=normalize(cameraPosition-P);
 float ndv=max(.001,dot(N,V));
 float fresnel=.0204+.9796*pow(1.-ndv,5.);
 vec4 projected=reflection*vec4(P,1.);
 vec2 st=projected.xy/projected.w*.5+.5;
 vec2 offset=(viewMatrix*vec4(N.x,0.,N.z,0.)).xy*vec2(.031,.055);
 vec3 spec=texture2D(mirror,clamp(st+offset,.001,.999)).rgb;
 float shallows=max(smoothstep(1.87,2.219,radius),1.-smoothstep(.38,.862,radius));
 float foam=0.;
 float turbulence=field.a;
 float contact=1.;
 float nearRocks=smoothstep(.441,.937,coast.g);
 float tide=clamp(.674+1.27*c.r+1.13*fleck.r+.861*b.b,0.,1.);
 float tideLine=lip*coast.r*smoothstep(.012,.423,coast.b+.16*max(0.,coast.a-.061));
 // The instantaneous meniscus and a quieter submerged fringe give the
 // little outcrops a common footprint with their actual reflection.
 float wetShelf=coast.b*smoothstep(.46,.851,coast.g);
 foam+=tideLine*tide*(.167+.291*field.a)+.056*nearRocks*max(0.,a.g+.47*b.b);
 for(int i=0;i<4;i++){
  vec4 b=floats[i];
  float d=length(p-b.xy);
  float phase=d*67.-t*6.13+b.w;
  float rim=exp(-abs(d-.221)*26.);
  foam+=rim*(.128+.067*sin(phase));
  contact*=smoothstep(.076,.297,d);
 }
 vec2 skiffAxis=mat2(cos(hull.z),sin(hull.z),-sin(hull.z),cos(hull.z))*(p-hull.xy);
 float skiff=length(skiffAxis*vec2(1.,.37));
 float station=-skiffAxis.y;
 float breadth=.095*(1.-pow(clamp(abs(station)*2.972,0.,1.),4.64));
 float gap=abs(skiffAxis.x)-breadth;
 float around=1.-smoothstep(.328,.347,abs(station));
 float meniscus=exp(-abs(gap-.004+.016*c.b)*79.)*around;
 float localSpeed=clamp(mix(load.x,load.y,step(0.,skiffAxis.x)),0.,1.48);
 float thrust=localSpeed*(1.+mix(helm.x,helm.y,step(0.,skiffAxis.x))*.168);
 float bowPress=smoothstep(-.076,.279,station)*thrust;
 float washWidth=gap-.027+.038*c.g+.027*fleck.b;
 float crestWash=bowPress*around*exp(-wetShelf*2.-abs(washWidth)*57.);
 float stream=smoothstep(.016,.327,abs(station))*(1.-smoothstep(.313,.368,station));
 float bulge=exp(-abs(gap-.052+.018*b.g)*34.)*around;
 float shear=bulge*stream*thrust;
 float stroke=clamp(dot(vec3(.644,.723,.314),vec3(fleck.b,c.r,b.g))+.527,.076,1.);
 foam+=meniscus*(.214+.867*stroke)*(.469+.443*thrust)+.876*crestWash+.363*shear;
 contact*=mix(1.,smoothstep(-.019,.079,gap),around);
 contact*=1.-.623*nearRocks;
 contact*=smoothstep(.33,.632,radius)*(1.-.56*smoothstep(2.125,2.229,radius));
 float varied=clamp(.72+.54*a.b+.27*b.b+crest*4.3,0.,1.);
 vec3 deep=mix(vec3(.0016,.009,.019),vec3(.007,.033,.041),varied);
 deep+=vec3(.011,.036,.031)*shallows;
 deep=mix(deep,vec3(.024,.058,.061)*(1.+c.b+.5*b.r),wetShelf*.776);
 deep+=vec3(.024,.071,.085)*(a.z+.68)*turbulence;
 deep*=.64+.48*ndv;
 vec3 color=mix(deep*mix(.21,1.,contact),spec,min(.99,.036+fresnel));
 // In-scattering from the painted seafloor, the lens sweep and harbour windows.
 vec2 D=vec2(sin(dir),-cos(dir));
 float axial=max(.002,dot(p,D)),across=dot(p,vec2(-D.y,D.x));
 float shaft=power*exp(-abs(across+slope.x*.071)/(.011+axial*.059))*smoothstep(.37,1.08,axial);
 vec3 amber=vec3(1.,.57,.163);
 color+=.27*amber*shaft*(1.+b.z)*contact;
 color+=lighting(N,V,lamp-P,amber*power*1.537,.089);
 color+=lighting(N,V,vec3(-3.86,2.6,-3.1)-P,vec3(1.,.612,.276)*1.46,.142);
 float moon=cook(N,V,normalize(vec3(.419,.65,-1.)),.146);
 color+=vec3(.136,.278,.448)*moon*.726/(1.+.086*moon);
 color+=vec3(.02,.04,.056)*pow(max(0.,dot(N,normalize(vec3(.32,.84,-.34)))),14.);
 for(int i=0;i<4;i++){
  vec4 b=floats[i];vec3 d=vec3(b.x-P.x,.222,b.y-P.z);
  color+=b.z*lighting(N,V,d,amber*.793,.198);
 }
 float lit=exp(-skiff*6.5);
 color+=lit*vec3(.32,.157,.047)*(.54+.65*c.z)*(.28+slope.y);
 color*=(1.-nearRocks*(.293+.206*coast.b))*(1.-around*.416*exp(-abs(gap)*24.));
 color+=vec3(.007,.026,.03)*tideLine*(1.+.86*b.b);
 foam+=.29*smoothstep(.021,.031,crest+a.z*.013)*smoothstep(.15,.37,c.z+.7*b.z);
 foam+=.43*shallows*max(0.,a.b+b.b*.57-.006);
 // Split the fast white breaking streak from finer air entrained in
 // green water. The latter persists beyond the first pair of stern waves.
 float bubble=clamp(.463+1.72*c.g+1.14*b.b+1.67*fleck.b,.016,1.);
 float winding=max(0.,field.b*1.123+field.a*.239);
 float cut=clamp((winding-.083+(.38*fleck.r+.281*c.b))*3.79,0.,1.);
 float lane=winding*(.337+.728*bubble+.237*tide)*(.486+.587*cut);
 float air=clamp(foam*(.713+b.z+.479*c.z)+lane,0.,.967);
 float wetLight=max(0.,dot(N,normalize(lamp-P)));
 vec3 bubbles=vec3(.343,.512,.534)*(.739+wetLight*.311+.479*stroke);
 bubbles+=amber*.114*shaft;
 color=mix(color,bubbles,air);
 color+=day*vec3(.019,.019,.021);
 gl_FragColor=vec4(max(color,vec3(0.)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
function grid(n){
 const g=new T.PlaneGeometry(4.432,4.432,n,n)
 g.rotateX(-Math.PI/2)
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)/2.216,z=p.getZ(i)/2.216
  p.setXYZ(i,x*Math.sqrt(1-z*z*.5)*2.216,0,z*Math.sqrt(1-x*x*.5)*2.216)
 }
 return g
}
export function estuary(g,M,renderer){
 const lite=matchMedia('(any-pointer:coarse)').matches
 const ledge=cutShelf(lite)
 const rippleSim=current(renderer,ledge.chart)
 const refl=new T.PerspectiveCamera(),matrix=new T.Matrix4()
 const target=new T.WebGLRenderTarget(512,288,{type:rippleSim.packed?T.UnsignedByteType:T.HalfFloatType,depthBuffer:true})
 const u={chart:{value:ledge.chart},load:{value:rippleSim.load},helm:{value:rippleSim.helm},t:{value:0},dir:{value:0},power:{value:0},day:{value:0},lamp:{value:v(0,2.807,0)},
  hull:{value:new T.Vector4()},floats:{value:buoys.map(([x,z],i)=>new T.Vector4(x,z,0,i*3.678))},
  mirror:{value:target.texture},reflection:{value:matrix},bath:{value:M.spectrum},basin:{value:null}}
 const material=new T.ShaderMaterial({uniforms:u,defines:{PACKED:rippleSim.packed?1:0},vertexShader:VERT,fragmentShader:FRAG})
 const surface=mesh(g,grid(lite?90:156),material)
 const rocks=shoreRocks(g,ledge,{u,surface})
 const spray=spindrift(g,u,lite,rippleSim.packed)
 surface.castShadow=false;surface.receiveShadow=false;surface.userData.dynamic=true
 const dir=v(),up=v(),n=v(0,1,0),pos=v(),p=new T.Plane(),k=new T.Vector4(),q=new T.Vector4()
 let kept=false
 function reflect(scene,camera,lite){
   if(!g.visible)return
   const h=g.position.y
   if(camera.position.y<h+.016)return
   const cap=lite?512:1200,dpr=Math.min(1,cap/renderer.domElement.width,840/renderer.domElement.height)
   target.setSize(Math.round(renderer.domElement.width*dpr),Math.round(renderer.domElement.height*dpr))
   // Reflect the *actual* off-axis camera and clip geometry below the
   // waterline. The desk under the clock must never show through its basin.
   pos.copy(camera.position);pos.y=2*h-pos.y
   dir.set(0,0,-1).applyQuaternion(camera.quaternion);dir.y*=-1
   up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1
   refl.position.copy(pos);refl.up.copy(up);refl.lookAt(pos.add(dir));refl.updateMatrixWorld()
   refl.projectionMatrix.copy(camera.projectionMatrix)
   matrix.multiplyMatrices(refl.projectionMatrix,refl.matrixWorldInverse)
   p.set(n,-h+.001).applyMatrix4(refl.matrixWorldInverse)
   k.set(p.normal.x,p.normal.y,p.normal.z,p.constant)
   const m=refl.projectionMatrix.elements
   q.set((Math.sign(k.x)+m[8])/m[0],(Math.sign(k.y)+m[9])/m[5],-1,(1+m[10])/m[14])
   k.multiplyScalar(2/k.dot(q))
   m[2]=k.x;m[6]=k.y;m[10]=k.z+1-.0003;m[14]=k.w
   refl.projectionMatrixInverse.copy(refl.projectionMatrix).invert()
   const shadows=renderer.shadowMap.autoUpdate,prev=renderer.getRenderTarget()
   try{
    surface.visible=false;renderer.shadowMap.autoUpdate=false
    renderer.setRenderTarget(target);renderer.render(scene,refl)
   }finally{surface.visible=true;renderer.setRenderTarget(prev);renderer.shadowMap.autoUpdate=shadows}
 }
 function update(dt,t,x,z,yaw,velocity,rot,power,day,floats){
  u.t.value=t;u.dir.value=rot;u.power.value=power;u.day.value=day
  u.lamp.value.y=g.position.y+1.437
  u.hull.value.set(x,z,yaw,velocity)
  for(let i=0;i<4;i++)u.floats.value[i].z=floats[i].sp.material.opacity
  u.basin.value=rippleSim.solve(dt,t,x,z,yaw,velocity)
  spray.update(t,x,z,yaw)
 }
 function reset(){rippleSim.reset();spray.reset()}
 function dispose(){
   rippleSim.dispose();target.dispose();ledge.chart.dispose();spray.dispose()
   rocks.geometry.dispose();rocks.material.dispose()
 }
 return {reflect,update,reset,poke:rippleSim.poke,surface,u,rocks,dispose}
}
