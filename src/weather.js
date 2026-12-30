import * as T from 'three'
import {prng,clamp,lerp} from './mechanism.js'
import {trail,smokeHistory,timeSlot,stackShader} from './windage.js'
import {bowHistory,bowSheet,bowShader,rockShader} from './spindrift.js'
import {level} from './swell.js'
import {v} from './workshop.js'

// Instanced water and soot particles. Positions are evaluated in metres,
// then projected against the depth buffer. Their world velocity determines
// the direction/length of each streak. There is no full-screen rain overlay.
const vertex=`
attribute vec4 sampleA;
attribute vec4 sampleB;
uniform float tempo,weather,strike,power;
uniform vec3 wind;
${timeSlot}
#if defined(STACK)
 ${stackShader}
#elif defined(BREAKER)
 ${rockShader}
#elif defined(SEASPRAY)
 ${bowShader}
#endif
uniform vec3 lensAt,beamDirection;
varying vec2 U,noiseUV;
varying vec4 tint;
varying float mode;
const vec3 foam=vec3(.274,.398,.497);
vec2 axis(vec3 v,vec3 p){
 vec3 h=(viewMatrix*vec4(p,1.)).xyz;
 vec3 j=(viewMatrix*vec4(v,0.)).xyz;
 vec2 f=j.xy-j.z*h.xy/min(-.13,h.z);
 return f*inversesqrt(.0000001+dot(f,f));
}
float lamp(vec3 P){
 vec3 dir=normalize(P-lensAt);
 return power*smoothstep(.982,.999,dot(dir,beamDirection));
}
void main(){
 U=uv*2.-1.;
 vec4 a=sampleA,b=sampleB;
 float t=tempo;
 float w=weather;
 vec3 p=vec3(0.);
 float amount=0.;
 vec2 up=vec2(0.,1.);
 float radius=0.,extent=0.;
 vec3 col=vec3(.12);
 float age=0.;

 mode=0.;
 #if defined(DOWNPOUR)
   vec3 fall=vec3(wind.x*(.71+a.w*.4),-9.6-4.6*b.x,wind.z);
   vec3 space=vec3(82.,44.,78.);
   vec3 offset=cameraPosition-vec3(41.,17.,74.);
   // Matching velocity and displacement is important. Multiplying a changing
   // gust by the whole mission clock eventually throws rain back upwind.
   vec3 travel=vec3(
     4.5*(t+.193*(1.-cos(.501*t))/.501+.061*sin(.741*t)/.741)*(.71+a.w*.4),
     t*fall.y,
     1.742*t+.764*(1.-cos(.43*t))/.43);
   p=mod(a.xyz*space+travel-offset,space)+offset;
   p.x+=.123*sin(.962*t+a.x*32.);
   up=axis(fall,p);
   float d=length(cameraPosition-p);
   float k=smoothstep(1.6,5.,d)*(1.-smoothstep(34.,70.,d));
   k*=1.-smoothstep(34.,41.,abs(p.x-cameraPosition.x));
   float glint=lamp(p);
   amount=k*(.186+.213*b.z+glint*.272)*w;
   amount*=smoothstep(.27,1.74,p.y)*(.29+.71*b.w);
   col=(vec3(.197,.299,.397)+strike*vec3(.63,.75,.849)+vec3(.88,.53,.152)*glint);
   radius=(.0031+.00053*d)*(.52+.6*b.y);
   extent=(.074+.094*b.z)*(1.+w*.31);
   mode=1.;
 #elif defined(STACK)
   float life=3.92+1.1*a.w;
   age=fract(a.x+t/life);
   float u=age*life,load,pulse;
   p=plume(t,u,load,pulse);
   float dispersion=sqrt(age)*u;
   // Momentum diffuses first. The heavier core rises less rapidly than
   // the pale outer wisps. The adjacent particles share a pressure pulse.
   p.y+=(3.18+1.33*b.x+.424*pulse+.39*load)*(pow(.054+u,.674)-.14);
   float wave=sin((t-u)*2.84);
   p.y+=.311*wave*age+(b.z-.5)*dispersion*.85;
   p.xz+=vec2(.196*sin(.856*t+b.z*7.9+u*3.49),.17*cos(.314*t+b.w*9.1+u*3.74))*(1.+1.49*dispersion);
   p.xz+=vec2(.247*wave,.188*sin((t-u)*3.17))*u;
   float c=sin(b.x*6.28+t*.132+b.y);
   up=vec2(c,sqrt(max(.0,1.-c*c)));
   radius=(.665+2.756*pow(age,.792))*(.81+.36*b.z+.083*pulse);
   extent=radius*(.719+.302*b.w);
   amount=(.268+.201*load)*smoothstep(.0,.011,age)*pow(1.-age,1.38)*(.848+.212*pulse);
   col=mix(vec3(.006,.009,.014),vec3(.104,.157,.192),min(1.,age+b.x*.26));
   col+=lamp(p)*vec3(.079,.052,.026)+strike*.137;
   mode=2.;
 #elif defined(SEASPRAY)
   vec3 vel;
   float lift,spin,side,tearing;
   #if defined(BREAKER)
     bool isMist=b.w>.942;
     float life=.749+.913*b.z;
     age=fract(a.x+t/life);
     float u=age*life;
     // The four near rock faces subtend more pixels than the lighthouse shelf.
     int i=b.x<.361?int(b.x*13.849):5+int((b.x-.361)*6.254);
     vec4 loc=rockAt(i,u);
     float l=loc.w;
     vec2 normal=faces[i].zw;
     vec2 tangent=vec2(-normal.y,normal.x);
     float along=(a.y-.5)*4.18;
     float edge=1.-.331*abs(along);
     float impulse=clamp(l*(.733+.49*edge),0.,1.);
     p=loc.xyz;
     p.xz+=along*tangent+normal*(.021+.54*a.z+.23*along);
     // Incoming momentum is deflected by the face, not by a random cone
     // around the summit. A minority of droplets carry over the ridge.
     vec2 rebound=normal*(.477+3.97*(a.w-.317)*impulse)+tangent*along*.354;
     vel=vec3(rebound.x,1.39+(1.746+5.92*b.y)*impulse,rebound.y);
     p.y-=.189;
     amount=clamp(.021+1.758*impulse,0.,1.)*w;
     vel.xz+=wind.xz*(.074+.087*u);
     lift=1.;spin=.127;tearing=.637;
   #else
     bool isMist=b.w>.978;
     float life=.52+.78*b.z;
     age=fract(a.x+t/life);
     float u=age*life;
     side=a.y<.5?-1.:1.;
     vec4 frame,release;
     bowAt(u,side,frame,release);
     vec2 dir=vec2(-sin(frame.z),-cos(frame.z));
     vec2 across=vec2(-dir.y,dir.x)*side;
     float speed=frame.w;
     float strength=clamp(speed*.266,0.,1.);
     float load=release.z,slam=release.w;
     float j=pow(a.w,1.69);
     float width=.287+j*(2.98-1.309*j)+.207*a.z;
     float distanceAhead=11.123-3.991*j;
     p.xz=frame.xy+dir*distanceAhead+across*width;
     p.y=mix(release.x,release.y,clamp((j-.101)*1.56,0.,1.));
     p.y+=.041+.135*(b.z-.5)+.268*strength*load;
     // A thin fan separates from the plates. Only re-entry pressure can
     // loft a tall plume. Low ripples never generate persistent fog.
     float thrust=.661+.601*b.x;
     float shoulder=1.-.456*j;
     float jet=slam*pow(b.y,.579)*shoulder;
     vec2 vz=across*(.589+thrust*(.611*speed+1.347*load)*shoulder+jet*2.69);
     vz+=dir*speed*(.137+.313*b.x);
     float rise=(.389+1.183*strength+1.866*load)*(.827+.764*b.y)*shoulder;
     vel=vec3(vz.x,rise+jet*5.47,vz.y);
     amount=(.122+1.157*sqrt(strength))*(.535+.997*load+1.41*jet);
     amount*=.935-.277*j;
     lift=.27+.68*load+.667*jet;spin=.117;
     tearing=clamp(.823+.416*load-1.038*jet,.26,1.);
   #endif
   float gravity=isMist?7.38:9.80665;
   p+=vel*u;
   p.y-=.5*gravity*u*u;
   p.xz+=wind.xz*(isMist?.278:spin)*u*u;
   vel.y-=u*gravity;
   vel.xz+=2.*wind.xz*spin*u;
   up=axis(vel,p);
   amount*=smoothstep(.0,.063,age)*(1.-smoothstep(.457,1.,age));
   float tinting=lamp(p);
   col=foam*(.559+.537*b.z)+strike*vec3(.55,.729,.926)+tinting*vec3(.516,.336,.18);
   if(isMist){
     radius=(.087+age*.66)*(.53+.865*b.y);
     extent=radius*(1.+.286*a.z);
     #ifdef BREAKER
     amount*=.054;
     #else
     amount*=.018*lift;
     #endif
     mode=2.;
   }else{
     radius=.0041+.0173*pow(a.z,1.93);
     extent=radius+.0049*length(vel);
     amount*=.879;
     mode=1.;
     // Near the impact front the water is still tearing into thin sheets.
     // Render those fragments as ragged flecks, not centimetre-sized globes.
     float thread=1.-smoothstep(.136,.534,u);
     if(b.w>.532&&thread>.0){
       float size=(.018+.036*a.z)*thread*tearing;
       radius+=size*.62;
       extent+=size*1.23;
       amount*=.64+.205*thread;
       mode=3.;
     }
   }
 #endif
 noiseUV=vec2(.37*a.w,.871*b.y)+vec2(age*.127,-age*.106)+U*.041;
 vec4 q=viewMatrix*vec4(p,1.);
 vec2 acrossBillboard=vec2(up.y,-up.x);
 q.xy+=acrossBillboard*radius*U.x+up*extent*U.y;
 tint=vec4(col,amount);
 gl_Position=projectionMatrix*q;
 if(amount<.001||q.z>-.03)gl_Position=vec4(3.,3.,3.,1.);
}`
const fragment=`
varying vec4 tint;
varying vec2 U,noiseUV;
varying float mode;
uniform sampler2D spray;
void main(){
 float d2=dot(U,U);
 float a=max(0.,1.-d2);
 if(mode>1.5){
   vec3 noise=texture2D(spray,noiseUV).rgb;
   float billow=.59+2.3*(noise.b-.5)+1.31*(noise.g-.5);
   a=clamp((1.4*a-.443+.64*billow)*a,.0,1.);
   a*=clamp(.4+billow,.0,1.37);
   if(mode>2.5){
    float line=texture2D(spray,noiseUV+vec2(.077*U.x,-.021*U.y)).g;
    float broken=smoothstep(.44,.726,line+.253*(noise.r-.5));
    a=smoothstep(.023,.86,a)*(.23+.77*broken);
   }
 }else{
   a*=a;
 }
 float al=clamp(tint.a*a,.0,.98);
 if(al<.002)discard;
 gl_FragColor=vec4(tint.rgb,al);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
function particles(group,U,count,defines,r,order){
 const basis=new T.PlaneGeometry(2,2),geo=new T.InstancedBufferGeometry()
 for(const k of ['position','uv'])geo.setAttribute(k,basis.getAttribute(k))
 geo.setIndex(basis.index)
 for(let k of ['sampleA','sampleB']){
  const attribute=new Float32Array(count*4)
  for(let i=0;i<attribute.length;i++)attribute[i]=r()
  geo.setAttribute(k,new T.InstancedBufferAttribute(attribute,4))
 }
 geo.instanceCount=count
 const mat=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,defines,uniforms:U,transparent:true,depthWrite:false})
 const sys=new T.Mesh(geo,mat)
 sys.frustumCulled=false;sys.renderOrder=order;group.add(sys)
 return sys
}
export function squall(scene,U,ship,lite){
 const group=new T.Group(),r=prng(983)
 scene.add(group)
 // Waterline sites surveyed on the instanced granite, plus the local
 // outward direction of each face. See qa/weather-sites.mjs.
 const shelf=[[-34.75,-28.75,-.45,.92],[-28,-28.75,.4,.91],[-24,-28,.55,.76],[-38.75,-30.5,-.67,.77],[-44.25,-31.75,-.31,.95],
  [-10.5,20.75,.66,.42],[-10.25,24.5,.93,-.41],[13.25,21.75,-.904,-.42],[11.25,26.5,-.991,.16]]
 const breakers=shelf.map(()=>new T.Vector4())
 const rock=trail(18,.111,[18])
 const shared={...U,surge:{value:breakers},wind:{value:v(4.76,0,1.773)},exhaust:{value:v()},bowWake:{value:new T.Vector4()},pressure:{value:0},
   faces:{value:shelf.map(([x,z,nx,nz])=>{const len=Math.hypot(nx,nz);return new T.Vector4(x,z,nx/len,nz/len)})},
   rockTrack:{value:rock.arrays[0]},rockStep:rock.step,rockAge:rock.age}
 const stack=smokeHistory(shared),sides=bowHistory(shared)
 const smoke=particles(group,shared,lite?74:170,{STACK:1},r,3)
 const stone=particles(group,shared,lite?2440:8961,{SEASPRAY:1,BREAKER:1},r,4)
 const wash=particles(group,shared,lite?1320:4741,{SEASPRAY:1},r,5)
 const rain=particles(group,shared,lite?2800:6399,{DOWNPOUR:1},r,6)
 const sheet=bowSheet(group,shared,lite)
 let last=NaN
 function tick(t,dt){
   if(!(t>=last&&t-last<.39))reset()
   const s=U.weather.value
   for(let i=0;i<shelf.length;i++){
     const [x,z]=shelf[i],height=level(x,z,t,s)
     const peak=height-level(x,z,t-.224,s)
     // Green water running over the ledge loses its normal momentum.
     // Avoid a high vertical jet once the rock has already submerged.
     const freeboard=clamp((1.27-height)*1.581)
     const weight=clamp(.171+.434*height+1.076*peak)*(.557+.443*freeboard)
     const p=breakers[i]
     p.set(x,Math.max(-.41,height),z,lerp(p.w,weight,1-Math.exp(-dt*6.42)))
     rock.values[0][i*2]=p.y;rock.values[0][i*2+1]=p.w
   }
   rock.push(t)
   ship.g.updateWorldMatrix(true,false)
   stack.update(t,ship)
   sides.tick(t,dt,ship)
   last=t
 }
 function reset(){
   last=NaN
   rock.reset();stack.reset();sides.reset()
   for(const p of breakers)p.w=0
 }
 return {group,smoke,stone,wash,rain,sheet,tick,shared,get slam(){return sides.slam},reset}
}
