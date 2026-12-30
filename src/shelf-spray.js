import * as T from 'three'
import {prng} from './mechanism.js'
import {trail,timeSlot} from './windage.js'
import {waves} from './buoyancy.js'

const samples=10
const vertex=`
uniform float t,gap,period;
uniform sampler2D basin;
uniform vec4 route[${samples}],forces[${samples}];
attribute vec4 origin,lane;
varying vec4 marine;
varying vec2 ellipse;
const float PI2=6.283185307;
${timeSlot}
void wave(vec2 p,vec2 dir,float period,float height,float offset,inout vec3 w){
 float k=PI2/period;
 w.z+=height*sin(dot(p,dir)*k-t*sqrt(.67*k)+offset);
}
float level(vec2 p){
 vec3 w=vec3(0.);
 ${waves}
 float h=texture2D(basin,p/4.72+.5).r;
 #if PACKED == 1
  h=(h-128./255.)*.053;
 #endif
 return w.z+h;
}
void main(){
 vec4 r=origin,k=lane;
 float side=r.x<.5?-1.:1.;
 float duration=.084+.111*k.x;
 float progress=fract(r.y+t/duration);
 float age=progress*duration;
 float f=slot(age,gap,period);
 int i=min(int(f),${samples-2});
 vec4 a=mix(route[i],route[i+1],fract(f));
 vec4 drive=mix(forces[i],forces[i+1],fract(f));
 vec2 bow=a.zw*inversesqrt(.00000001+dot(a.zw,a.zw)),beam=vec2(-bow.y,bow.x);
 bool stem=k.w>.245;
 float station=stem?.201+.119*r.z:-.16-.132*r.z;
 float speed=clamp(side<0.?drive.x:drive.y,0.,1.445);
 float press=max(0.,side*(drive.z-station*drive.w));
 float amount=min(1.413,speed+.353*press);
 if(amount<.074){gl_Position=vec4(2.,2.,2.,1.);return;}
 float width=.095*(1.-pow(abs(station)/.336,4.64));
 float lateral=side*(width+.005+.018*k.y);
 vec2 point=a.xy+bow*station+beam*lateral;
 vec2 v=bow*speed*(.148+.359*k.x)+beam*side*(.072+.34*k.z)*amount;
 vec2 xz=point+v*age;
 float y=level(xz);
 // The small aureole rolls out from the hull, then falls back on the
 // instantaneous wave. Keep height on the scale of the model's freeboard.
 float arc=4.*progress*(1.-progress);
 float rise=(.0021+.015*k.y*k.y)*amount*(stem?1.:.533);
 y+=.002+arc*rise;
 vec4 eye=modelViewMatrix*vec4(xz.x,y,xz.y,1.);
 vec3 velocity=mat3(modelViewMatrix)*vec3(v.x,4.*(1.-2.*progress)*rise/duration,v.y);
 vec2 up=velocity.xy-velocity.z*eye.xy/min(-.016,eye.z);
 up*=inversesqrt(dot(up,up)+.0000004);
 float radius=.00072+.00161*r.w*r.w;
 ellipse=uv*2.-1.;
 eye.xy+=radius*(vec2(up.y,-up.x)*ellipse.x+up*ellipse.y*(1.33+1.28*k.z*amount));
 float light=.527+.71*k.z;
 float alpha=clamp(arc*amount*(.57+.334*r.w),0.,.906);
 marine=vec4(vec3(.642,.799,.849)*light,alpha);
 gl_Position=projectionMatrix*eye;
}
`
const fragment=`
varying vec4 marine;
varying vec2 ellipse;
void main(){
 float a=clamp(1.-dot(ellipse,ellipse),0.,1.);
 if(a<.037)discard;
 gl_FragColor=vec4(marine.rgb,marine.a*a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`
export function spindrift(parent,u,lite,packed){
 const n=lite?137:337
 const log=trail(samples,.027,[4,4])
 const uniforms={t:u.t,basin:u.basin,gap:log.age,period:log.step,
   route:{value:log.arrays[0]},forces:{value:log.arrays[1]}}
 const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
   defines:{PACKED:packed?1:0},vertexShader:vertex,fragmentShader:fragment})
 const g=new T.InstancedBufferGeometry(),p=new T.PlaneGeometry(1,1)
 g.setIndex(p.index);g.setAttribute('position',p.attributes.position);g.setAttribute('uv',p.attributes.uv)
 const r=prng(23183)
 for(const key of ['origin','lane']){
  const a=new Float32Array(4*n)
  for(let i=0;i<a.length;i++)a[i]=r()
  g.setAttribute(key,new T.InstancedBufferAttribute(a,4))
 }
 g.instanceCount=n
 const o=new T.Mesh(g,material)
 o.name='白鹭 · 舷边沫'
 o.frustumCulled=false;o.userData.dynamic=true
 parent.add(o)
 let last=-1
 function update(t,x,z,yaw){
   const a=log.values[0]
   a[0]=x;a[1]=z;a[2]=-Math.sin(yaw);a[3]=-Math.cos(yaw)
   const f=u.load.value
   f.toArray(log.values[1])
   log.push(t)
   if(f.x+f.y>.074||Math.abs(f.z)>.068)last=t
   o.visible=t-last<.21
 }
 return {update,reset(){log.reset();last=-1},dispose(){g.dispose();material.dispose()}}
}
