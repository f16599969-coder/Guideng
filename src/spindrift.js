import * as T from 'three'
import {clamp,lerp,ease} from './mechanism.js'
import {level,swellShader} from './swell.js'
import {trail,timeSlot} from './windage.js'

// Two independent chains of pressure probes. Bow and shoulder heights are
// relative to the vessel's waterline, so both a rising wave and a pitching bow
// can cause a wet entry. The latch holds only the impulse, not all later spray.
function hullSide(sign){
 const probe=new T.Vector3()
 const depths=new Float64Array(2)
 const waters=new Float64Array(2)
 let pressure=0,pulse=0,cooldown=0,ready=false
 function tick(t,dt,strength,matrix){
  pulse*=Math.exp(-5.61*dt)
  cooldown=Math.max(0,cooldown-dt)
  let force=0,hit=0
  for(let j=0;j<2;j++){
    probe.set(sign*(j?1.75:.754),j?-.041:-.073,j?-8.16:-10.41).applyMatrix4(matrix)
    const y=level(probe.x,probe.z,t,strength)
    const depth=y-probe.y
    const entry=ready&&dt>1e-5?(depth-depths[j])/dt:0
    const wet=ease((depth+.487)/.715)
    if(ready&&cooldown<=0&&depths[j]<=0&&depth>0&&entry>.21){
     hit=Math.max(hit,clamp(entry*1.05)*(j?.796:1))
    }
    force+=(j?.362:.638)*(.076+.492*wet+.377*clamp(entry*1.147)*(.19+.81*wet))
    waters[j]=y;depths[j]=depth
  }
  if(hit>0){pulse=Math.max(pulse,hit);cooldown=.372}
  const drive=clamp(force+.377*pulse)
  pressure=ready?lerp(pressure,drive,1-Math.exp(-dt*14.71)):drive
  ready=true
 }
 function store(out){
  out[0]=waters[0];out[1]=waters[1];out[2]=pressure;out[3]=pulse
 }
 function reset(){pressure=pulse=cooldown=0;ready=false}
 return {tick,store,reset,get pulse(){return pulse},get pressure(){return pressure}}
}
const sprayCount=34
export function bowHistory(shared){
 const port=hullSide(-1),star=hullSide(1),corner=new T.Vector3()
 const log=trail(sprayCount,1/24,[4,4,4])
 const load=new T.Vector2(),jets=new T.Vector2()
 Object.assign(shared,{
   shipTrack:{value:log.arrays[0]},portTrack:{value:log.arrays[1]},starTrack:{value:log.arrays[2]},
   bowStep:log.step,bowAge:log.age,portStarboard:{value:load},impulses:{value:jets}
 })
 function tick(t,dt,ship){
  const mat=ship.g.matrixWorld,s=shared.weather.value
  port.tick(t,dt,s,mat);star.tick(t,dt,s,mat)
  load.set(port.pressure,star.pressure);jets.set(port.pulse,star.pulse)
  const f=shared.vessel.value
  f.toArray(log.values[0])
  port.store(log.values[1]);star.store(log.values[2])
  log.push(t)
  shared.pressure.value=.5*(load.x+load.y)
  corner.set(0,-.073,-10.382).applyMatrix4(mat)
  shared.bowWake.value.set(corner.x,.5*(log.values[1][0]+log.values[2][0]),corner.z,shared.pressure.value)
 }
 return {tick,reset(){log.reset();port.reset();star.reset();load.set(0,0);jets.set(0,0)},get slam(){return Math.max(jets.x,jets.y)}}
}

export const bowShader=`
uniform vec4 shipTrack[${sprayCount}],portTrack[${sprayCount}],starTrack[${sprayCount}];
uniform float bowStep,bowAge;
void bowAt(float u,float side,out vec4 frame,out vec4 release){
 float f=slot(u,bowAge,bowStep);
 int i=min(int(f),${sprayCount-2});
 float h=fract(f);
 frame=mix(shipTrack[i],shipTrack[i+1],h);
 if(side<0.)release=mix(portTrack[i],portTrack[i+1],h);
 else release=mix(starTrack[i],starTrack[i+1],h);
}
`

// Two time samples share a vec4. Keeping the granite sites separate
// from their wave height histories lets the combined sheet shader fit
// the WebGL2 minimum vertex-uniform budget without a vertex texture upload.
export const rockShader=`
 uniform vec4 rockTrack[81],faces[9];
 uniform float rockStep,rockAge;
 vec2 crestAt(int k){
  vec4 h=rockTrack[k/2];
  return 2*(k/2)==k?h.xy:h.zw;
 }
 vec4 rockAt(int site,float u){
  float f=slot(u,rockAge,rockStep);
  int i=min(16,int(f))*9+site;
  vec2 wave=mix(crestAt(i),crestAt(i+9),fract(f));
  return vec4(faces[site].x,wave.x,faces[site].y,wave.y);
 }
`

// Narrow, broken sheets close the gap between the wet hull and airborne
// droplets. Evaluate the same Gerstner components as the open water. Solve
// the horizontal inverse before lifting the crest, just like the CPU probes.
const sheetVertex=`
${timeSlot}
${bowShader}
${rockShader}
uniform vec4 vessel;
uniform sampler2D spray;
uniform vec2 portStarboard,impulses;
uniform vec3 beamDirection,lensAt,wind;
uniform float tempo,weather,power;
varying vec3 wake;
varying vec3 energy;
varying vec2 waveUV;
void sea(vec2 dir,vec4 w,float chop,vec2 x,float q,inout vec3 d,inout vec2 ignored,inout float fold){
 float p=dot(x,dir)*w.x-tempo*w.y+w.w;
 float h=q*w.z;
 d.xz+=dir*(chop*h*cos(p));
 d.y+=h*sin(p);
}
vec3 swell(vec2 x){
 vec3 disp=vec3(0.);float q=weather,fold=0.;vec2 gradient=vec2(0.);
 ${swellShader}
 return disp;
}
// Follow the first fraction of a second continuously before the leading
// sheet breaks into the ballistic fragments. Each row records a different
// birth time, so the crest peels away instead of remaining fixed to the hull.
void fan(float side,float station,float life){
 float age=life*.573;
 vec4 frame,release;
 bowAt(age,side,frame,release);
 float speed=clamp(frame.w*.266,0.,1.);
 float load=release.z,jet=release.w;
 vec2 dir=vec2(-sin(frame.z),-cos(frame.z)),normal=side*vec2(-dir.y,dir.x);
 float j=station;
 float advance=11.166-4.137*j;
 float x=.227+3.046*j-1.361*j*j;
 float turn=.37*side+12.3*j+2.866*(tempo-age);
 float streak=1.+.119*sin(turn)+.152*cos(turn*2.12-.63)+.078*sin(49.1*j+turn);
 vec2 birth=frame.xy+advance*dir+x*normal;
 float strength=.11+.873*speed+.475*load;
 vec2 vel=normal*(.418+(.64*frame.w+1.167*load)*(1.-.396*j)+jet*1.14)*streak+dir*(frame.w*.246);
 vec2 now=birth+age*vel;
 float lift=(.438+1.209*speed+1.739*load+jet*2.96)*streak*(1.-.466*j);
 float height=mix(release.x,release.y,smoothstep(.125,.795,j));
 height+=.036+age*(lift-4.9033*age);
 vec3 world=vec3(now.x,height,now.y);
 float glow=power*smoothstep(.982,.9994,dot(normalize(world-lensAt),beamDirection));
 float fade=(1.-smoothstep(.41,1.,life))*(1.-smoothstep(.47,1.,j))*smoothstep(.0,.133,j);
 fade*=smoothstep(.0,.224,speed)*(.371+.532*load+jet*.49);
 waveUV=vec2(j*2.51+side*.41,life*.67-tempo*.677);
 wake=vec3(life+2.,streak,fade);
 energy=vec3(strength,glow,jet);
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
// A wave breaks into a continuous fan at the rock before tearing into
// the individual airborne flecks. Its base stays pinned to the face.
void breaker(int i,float x,float life){
 float age=life*.71;
 float phase=.087*(1.+sin(5.23*x+float(i)*1.19));
 vec4 origin=rockAt(i,age+phase);
 float p=origin.w;
 vec2 n=faces[i].zw,tangent=vec2(-n.y,n.x);
 float offset=x*4.19-2.095;
 float head=1.-smoothstep(.49,2.096,abs(offset));
 float load=p*(.71+.29*head);
 float ph=offset*5.38+float(i)*3.37+1.773*(tempo-age);
 float variation=.872+.144*sin(ph)+.113*cos(ph*3.147);
 float crease=.203*cos(5.7*offset+float(i))-.126*offset*offset;
 vec2 base=origin.xz+n*(.431+crease+.276*offset)+tangent*offset;
 float splay=.819*offset+.34*sin(ph*1.311);
 vec2 v=n*(1.131+.847*load*variation+splay)+tangent*(.99*offset+.27*sin(ph));
 vec2 now=base+v*age+wind.xz*.132*age*age;
 float vel=(.716+4.63*load)*variation;
 vec3 world=vec3(now.x,origin.y-.161+age*(vel-4.9033*age),now.y);
 float shimmer=power*smoothstep(.982,.9994,dot(normalize(world-lensAt),beamDirection));
 float fade=smoothstep(.159,.777,p)*head*(1.-smoothstep(.302,.896,life));
 waveUV=vec2(x*1.47+float(i)*.217,life*.897-tempo*.641);
 wake=vec3(life+2.,variation,fade);
 energy=vec3(.934,shimmer,p);
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
// Short-lived aerated backwash spreading away from the point of impact.
// Query the pressure at its arrival time instead of using the current crest.
void backwash(int i,float x,float r){
 float offset=2.0*x-1.;
 float speed=2.551;
 float radius=.037+2.697*r;
 float age=.137+radius/speed;
 vec4 h=rockAt(i,age);
 vec2 n=faces[i].zw,tangent=vec2(-n.y,n.x);
 vec2 base=h.xz+tangent*(offset*(1.78+radius*.716))+n*(radius*(1.-.291*offset*offset)+offset*.431);
 vec3 chip=texture2D(spray,base*.234+tempo*vec2(-.031,.048)).rgb-.5;
 base+=chip.rg*.419;
 vec2 preimage=base-swell(base).xz;
 float height=swell(preimage).y;
 float foam=smoothstep(.146,.874,h.w);
 float coverage=(1.-smoothstep(.081,.997,abs(offset)))*(1.-smoothstep(.157,.974,r));
 float ridge=exp(-pow(abs((r-.241)*5.23+chip.r),2.));
 float lift=.051+.193*ridge*coverage*foam+.039*chip.g;
 vec3 world=vec3(base.x,height+lift,base.y);
 float glow=power*smoothstep(.982,.9994,dot(normalize(world-lensAt),beamDirection));
 wake=vec3(r,ridge,coverage);
 energy=vec3(.189+1.413*foam,glow,.571+chip.b);
 waveUV=base*.271+vec2(.047,-.072)*tempo;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
void main(){
 if(position.z>11.5){backwash(int(position.z)-12,position.x,position.y);return;}
 if(position.z>2.5){breaker(int(position.z)-3,position.x,position.y);return;}
 if(abs(position.z)>1.5){fan(sign(position.z),position.x,position.y);return;}
 float side=position.z,u=position.x,r=position.y;
 float load=side<0.?portStarboard.x:portStarboard.y;
 float jet=side<0.?impulses.x:impulses.y;
 float speed=pow(clamp(vessel.w/4.33,.0,1.),.718);
 float head=smoothstep(0.,.053,u);
 float tail=1.-smoothstep(.244,.764,u);
 float strength=head*tail;
 float distanceAft=u*17.689;
 float advance=11.463-distanceAft;
 // The waterline tapers sharply forward of the turn of the bilge.
 // -.1m starts inside the wet plates so the contact is never drawn on air.
 float edge=.027+2.782*(1.-exp(-distanceAft*.237))-.115*smoothstep(.64,1.,u);
 float irregular=.51+.173*sin(advance*3.75+tempo*4.91+side*1.71)
                    +.185*cos(advance*5.97+tempo*7.87-side*3.16+r)
                    +.146*sin(advance*1.847+tempo*2.271+side);
 float drift=.198+.681*speed+.718*load+.374*jet;
 float span=(.224+drift*(.528+2.37*sqrt(u)))*(.841+.387*irregular);
 float lip=.217+.164*irregular+.081*u;
 float crest=exp(-pow(abs((r-lip)*4.9),2.));
 float spill=.068+.231*crest+.066*irregular;
 float lift=.036+strength*(.21+.81*speed)*drift*(spill+.453*jet*crest)*(1.-.61*u);
 vec2 heading=vec2(-sin(vessel.z),-cos(vessel.z));
 vec2 lateral=vec2(-heading.y,heading.x)*side;
 vec2 base=vessel.xy+advance*heading+lateral*(edge-.092+r*span+.048*irregular);
 vec3 chip=texture2D(spray,base*.287+tempo*vec2(.029,.084)).rgb-.5;
 lift*=clamp(.938+.664*chip.g+.48*chip.b,.49,1.439);
 base+=.234*chip.gb*strength;
 vec2 preimage=base-swell(base).xz;
 float height=swell(preimage).y;
 vec3 world=vec3(base.x,height+lift,base.y);
 vec3 aim=normalize(world-lensAt);
 float lamp=power*smoothstep(.982,.9994,dot(aim,beamDirection));
 wake=vec3(r,crest,strength);
 energy=vec3((.048+1.142*speed)*(.782+.711*load+.474*jet),lamp,irregular);
 waveUV=base*.289+vec2(.0131,-.0641)*tempo;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`
const sheetFragment=`
uniform sampler2D spray;
uniform float strike,tempo;
varying vec3 wake;
varying vec3 energy;
varying vec2 waveUV;
void main(){
 vec3 noise=texture2D(spray,waveUV).rgb-.5;
 vec3 fine=texture2D(spray,vec2(-waveUV.y,waveUV.x)*3.6+tempo*.036).rgb-.5;
 float r=wake.x;
 if(r>1.5){
   float age=r-2.;
   float rupture=noise.r+.687*noise.b+.567*fine.g;
   float seam=smoothstep(.143,.598,age-.63*rupture);
   float alpha=wake.z*(.807+.274*noise.b-.705*seam)*energy.x;
   alpha*=smoothstep(-.196,.297,rupture+.232-.273*age);
   if(alpha<.009)discard;
   vec3 color=vec3(.19,.313,.429)+vec3(.26,.153,.062)*energy.y+vec3(.31,.427,.573)*strike;
   color*=clamp(.758+.596*rupture+.114*energy.z+.13*wake.y,.0,1.457);
   gl_FragColor=vec4(color,clamp(alpha,.0,.879));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   return;
 }
 float crest=clamp(wake.y+.274*noise.r+.431*noise.g,.0,1.);
 float brightness=clamp(.143+.582*crest+.231*energy.z+.86*noise.b+.842*noise.r+.628*fine.b,.0,1.);
 float fade=1.-smoothstep(.36,1.,r+.19*noise.g);
 float density=.084+.558*brightness+.414*crest+.637*noise.g+.417*fine.r;
 float alpha=clamp(density*fade*energy.x*wake.z,.0,.961);
 if(alpha<.012)discard;
 vec3 light=vec3(.242,.389,.479)+vec3(.258,.131,.046)*energy.y+strike*vec3(.369,.464,.641);
 vec3 body=vec3(.009,.043,.061);
 vec3 color=mix(body,light,brightness)*(.667+.15*energy.z+.143*crest+.316*fine.b+.29*noise.r);
 gl_FragColor=vec4(color,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`

export function bowSheet(group,shared,lite){
 const positions=[],indices=[]
 // Modes ±1/±2 are the hull and bow. Modes 3–11 are breakers,
 // 12–20 are backwash. All the sheets share a single draw call.
 const surfaces=[-1,1,-2,2]
 for(let i=3;i<=20;i++)surfaces.push(i)
 for(const side of surfaces){
  const fan=Math.abs(side)>1,rock=side>2
  const columns=side>11?(lite?7:13):rock?(lite?10:21):fan?(lite?18:34):(lite?39:71)
  const steps=side>11?(lite?4:6):fan?(lite?5:11):(lite?5:9)
  for(let i=0;i<=columns;i++)for(let j=0;j<=steps;j++){
   const v=positions.length/3
   const s=i/columns
   positions.push(fan?s:s*(.537+.463*s),j/steps,side)
   if(i&&j){
     const a=v-steps-2
     indices.push(a,v-1,v,a,v,a+1)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(indices)
 const mat=new T.ShaderMaterial({vertexShader:sheetVertex,fragmentShader:sheetFragment,
   transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:shared})
 mat.forceSinglePass=true
 const sheets=new T.Mesh(geo,mat)
 sheets.renderOrder=2;sheets.frustumCulled=false
 group.add(sheets)
 return sheets
}
