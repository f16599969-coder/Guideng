import * as T from 'three'
import {angle,clamp,lerp} from './mechanism.js'
import {side,width} from './shelf-stone.js'

const tick=1/60
const passes=7
const stamp=`
varying vec2 basinUV;
void main(){
 basinUV=uv;
 gl_Position=vec4(position.xy,0.,1.);
}
`
const integrate=`
varying vec2 basinUV;
uniform sampler2D prior,chart;
uniform vec4 contact,load,helm;
uniform vec2 request;
uniform float force,elapsed;
uniform bool fresh,returning;
const float grid=1./${side}.;
const float span=${width};
float gaussian(vec2 p){return exp(-dot(p,p));}
float bell(float x){return exp(-x*x);}
float cell(vec2 p){
 vec3 v=fract(vec3(p.xyx)*vec3(.1071,.11413,.1037));
 v+=dot(v,v.zyx+29.77);
 return fract((v.x+v.y)*v.z);
}
vec4 water(vec2 uv){
 vec4 s=texture2D(prior,uv);
 #if PACKED == 1
   s.rg=(s.rg-128./255.)*.053;
 #endif
 return s;
}
vec4 store(vec4 value){
 #if PACKED == 1
   value.rg=128./255.+value.rg/.053;
 #endif
 return value;
}
void main(){
 vec2 uv=basinUV;
 vec4 coast=texture2D(chart,uv);
 if(coast.r<.5){gl_FragColor=store(vec4(0.));return;}
 vec2 p=(uv-.5)*span,q=p-contact.xy;
 vec2 bow=contact.zw,beam=vec2(-bow.y,bow.x);
 float across=dot(q,beam),ahead=dot(q,bow),x=abs(across),d=sign(across);
 float aft=-ahead-.297;
 float fleck=cell(floor(uv*${side}.));
 float fizz=cell(floor(uv*${side}.)+floor(34.*elapsed));
 if(fresh){
  // A table transfer occurs after a long interval without solver ticks.
  // Carry two distinct, phase-offset lanes into the returning composition.
  float lane=x-(.106+.181*max(aft,0.))+.009*sin(53.*ahead+3.414*d);
  float bowWash=bell(lane/.029)*smoothstep(-.344,.021,aft)*(1.-smoothstep(.164,1.49,aft));
  float keel=bell(across/.064)*smoothstep(-.058,.024,aft)*(1.-smoothstep(.13,1.03,aft));
  vec2 trace=vec2(.68*bowWash+.386*keel,.49*bowWash+.73*keel)*(.541+.513*fleck);
  gl_FragColor=store(vec4(0.,0.,returning?trace:vec2(0.)));
  return;
 }
 vec2 stepU=vec2(grid,0.);
 vec4 now=water(uv);
 // Reflect the water at a solid cell face. The no-flow stencil was
 // measured from the same geometry used to render the shoreline.
 vec4 walls=mod(floor((coast.a*255.+.5)/vec4(1.,2.,4.,8.)),2.);
 vec4 avg=(mix(water(uv+stepU),now,walls.x)+mix(water(uv-stepU),now,walls.y)
   +mix(water(uv+stepU.yx),now,walls.z)+mix(water(uv-stepU.yx),now,walls.w))*.25;
 float lap=avg.r-now.r;
 // Resolve the first reflection. Dissipate shorter waves against the
 // uneven stones more rapidly than against the turned brass lip.
 float coastDrag=coast.g*(.009+.036*coast.b);
 float surface=now.r+(now.r-now.g)*(.982-coastDrag)+lap*.925;
 float screw=clamp(.698*(load.x+load.y),0.,1.45);
 float speed=clamp(.5*(load.x+load.y),0.,1.7);
 float localSpeed=max(0.,mix(load.x,load.y,step(0.,across)));
 float outer=mix(helm.x,helm.y,step(0.,across));
 float transverse=load.z-load.w*ahead;
 float spread=smoothstep(-.319,-.024,aft)*(1.-smoothstep(.014,.812,aft));
 float propeller=bell(across/.127)*spread;
 float flow=spread*bell((x-.119-.19*aft)/.094);
 // A semi-Lagrangian backtrace carries air away from the hull. The two
 // components are short-lived bubbles and slower sub-surface agitation.
 vec2 drift=beam*((d*.266-.068*sin(aft*39.17+d*2.61+elapsed*7.1))*flow*localSpeed)
          -bow*(.211*propeller*screw);
 vec2 origin=uv-drift/(60.*span);
 vec2 froth=mix(water(origin).ba,avg.ba,vec2(.014,.036));
 float bubbles=froth.x*(.944+.011*fleck),churn=froth.y*(.963+.013*fleck);
 float stem=gaussian(vec2(across/.047,(ahead-.272)/.058));
 float back=gaussian(vec2(across/.06,(ahead+.289)/.067));
 float shoulder=gaussian(vec2((x-.094)/.024,(ahead-.082)/.14));
 float sideLoad=gaussian(vec2((x-.093)/.04,ahead/.212));
 float slip=clamp(d*transverse*3.12,-1.,1.);
 // The displaced bow volume is balanced by a depression across the
 // shoulder and stern. Sway pushes against the jetty even at low RPM.
 surface+=speed*(.001284*stem-.000846*back-.000067*shoulder);
 surface+=.000482*sideLoad*slip;
 float crest=bell((x-(.026+.301*(.312-ahead)))/.019)*bell((ahead-.239)/.083);
 float wash=bell((x-.11-.186*(aft+.171)-.011*sin(aft*39.+d*4.72+elapsed*6.53))/.019)*bell((aft+.144)/.142);
 float jet=bell((x-.023-.009*cos(43.*aft+4.73*d+elapsed*4.34))/.027)*bell((aft-.01)/.079);
 float aerate=clamp(localSpeed*.787,0.,1.356);
 float fizzing=(.316+.889*fizz)*(.612+.669*fleck);
 float crossWash=max(0.,slip)*sideLoad;
 float foam=aerate*(.252*crest+.041*shoulder+.562*wash+.123*jet)*(.913+.163*outer)+.119*crossWash;
 float band=aerate*(.174*wash+.028*shoulder+.041*crest)*(.946+.534*outer)+.091*jet*screw;
 bubbles+=foam*fizzing;
 churn+=(band+.057*crossWash)*fizzing;
 // A shore strike can make faint bubbles and a returning ripple, even
 // when there is no longer any active thrust from the stopped launch.
 float hit=smoothstep(.00091,.0067,abs(lap)+abs(now.r-now.g)*.71)*coast.g;
 bubbles+=hit*(.026+.119*fizz);
 churn+=hit*.071;
 if(force>0.){
    float r=distance(p,request);
    surface+=force*(.009*exp(-r*r*373.)-.012*exp(-r*r*1683.));
    bubbles+=force*.41*exp(-r*r*313.);
    churn+=force*.22*exp(-r*r*114.);
 }
 gl_FragColor=store(vec4(clamp(surface,-.025,.025),now.r,clamp(bubbles,0.,1.),clamp(churn,0.,1.)));
}
`

// Time interpolation keeps the loads and the deposited tracks independent
// of how many 60 Hz solver steps fit into one actual display frame.
export function current(renderer,chart){
 const packed=!renderer.extensions.has('EXT_color_buffer_float')
 const targets=[0,1].map(()=>new T.WebGLRenderTarget(side,side,{
   type:packed?T.UnsignedByteType:T.HalfFloatType,format:T.RGBAFormat,depthBuffer:false,
   generateMipmaps:false,magFilter:T.LinearFilter,minFilter:T.LinearFilter
 }))
 const load=new T.Vector4(),helm=new T.Vector4(),contact=new T.Vector4()
 const u={chart:{value:chart},prior:{value:null},contact:{value:contact},load:{value:load},helm:{value:helm},
   request:{value:new T.Vector2()},force:{value:0},elapsed:{value:0},fresh:{value:true},returning:{value:false}}
 const step=new T.ShaderMaterial({uniforms:u,vertexShader:stamp,fragmentShader:integrate,
   defines:{PACKED:packed?1:0},depthWrite:false,depthTest:false})
 const mesh=new T.Mesh(new T.PlaneGeometry(2,2),step)
 const scene=new T.Scene(),camera=new T.Camera()
 mesh.frustumCulled=false;scene.add(mesh)
 let carry=0,write=0,resetting=true,clock=0,prevTime=-1
 let px=0,pz=0,py=0,qx=0,qz=0,qy=0
 function expose(init){
   u.fresh.value=init
   u.elapsed.value=clock
   u.prior.value=targets[1-write].texture
   renderer.setRenderTarget(targets[write]);renderer.render(scene,camera)
   write=1-write
 }
 function reset(){
   carry=clock=0
   prevTime=-1;resetting=true
   u.force.value=0
   load.set(0,0,0,0)
   helm.set(0,0,0,0)
 }
 function solve(dt,t,x,z,yaw,velocity){
   const back=prevTime>=0&&t-prevTime>6.4
   const jump=back||t<prevTime||Math.abs(x-px)+Math.abs(z-pz)>.5
   prevTime=t
   if(jump&&!resetting){resetting=true;carry=0;clock=0;u.force.value=0}
   const span=clamp(dt,0,tick*passes)
   carry+=span
   const shouldDraw=resetting||carry+1e-9>=tick
   if(shouldDraw){
    const original=renderer.getRenderTarget()
    try{
     if(resetting){
      px=qx=x;pz=qz=z;py=qy=yaw
      contact.set(x,z,-Math.sin(yaw),-Math.cos(yaw))
      load.set(0,0,0,0);helm.set(0,0,0,0)
      u.returning.value=back
      expose(true)
      resetting=false
     }
     const reversal=Math.abs(angle(yaw-py))>1.51||Math.abs(angle(yaw-qy))>1.51
     if(reversal){py=qy=yaw;helm.set(0,0,0,0)}
     for(let k=0;carry+1e-9>=tick&&k<passes;k++){
       carry=Math.max(0,carry-tick)
       const alpha=span?clamp(1-carry/span):1
       const sx=lerp(px,x,alpha),sz=lerp(pz,z,alpha),a=py+angle(yaw-py)*alpha
       const yawRate=clamp(angle(a-qy)/tick,-5,5)
       const mid=qy+.5*angle(a-qy)
       const ax=-Math.sin(mid),az=-Math.cos(mid)
       const vx=(sx-qx)/tick,vz=(sz-qz)/tick
       const fwd=clamp(vx*ax+vz*az,0,2.8)
       const slip=clamp(vz*ax-vx*az,-1.08,1.08)
       // Rigid-body velocity at each rail. The inboard screw loses
       // forward speed while its outboard counterpart sweeps a longer arc.
       const port=Math.max(0,fwd-.098*yawRate),star=Math.max(0,fwd+.098*yawRate)
       load.set(port,star,slip,yawRate)
       const bias=clamp((star-port)/Math.max(.131,port+star)*6.52,-1,1)
       const turn=lerp(helm.z,bias,.184)
       helm.set(-turn,turn,turn,velocity)
       contact.set(sx,sz,-Math.sin(a),-Math.cos(a))
       expose(false)
       u.force.value=0;clock+=tick
       qx=sx;qz=sz;qy=a
     }
    }finally{renderer.setRenderTarget(original)}
   }
   px=x;pz=z;py=yaw
   return targets[1-write].texture
 }
 return {solve,reset,packed,load,helm,
  poke(x,z,strength){u.request.value.set(x,z);u.force.value=clamp(strength,0,2.5)},
  dispose(){targets.forEach(target=>target.dispose());mesh.geometry.dispose();step.dispose()}}
}
