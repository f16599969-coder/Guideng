import * as T from 'three'
import {clamp,ease,lerp,prng} from './mechanism.js'
import {swellShader,level} from './swell.js'
import {breadth,height} from './rorqual-form.js'
import {cascade} from './rorqual-release.js'

const swell=`
uniform float tempo,weather;
void sea(vec2 dir,vec4 k,float chop,vec2 x,float q,inout vec3 disp,inout vec2 gradient,inout float fold){
 float a=k.x*dot(x,dir)-tempo*k.y+k.w;
 disp.xz+=k.z*q*chop*cos(a)*dir;
 disp.y+=k.z*q*sin(a);
}
vec3 waves(vec2 x){
 vec3 disp=vec3(0.);float q=weather,fold=0.;vec2 gradient=vec2(0.);
 ${swellShader}
 return disp;
}
float seaLevel(vec2 x){return waves(x-waves(x).xz).y;}
`
const closeFragment=`
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`
// Two strips stay in contact with the whale's sides. A third patch captures
// a broad slick, the splashdown and its decaying rings on the moving sea.
const foamVS=swell+`
uniform float phase;
uniform vec3 centre;
uniform vec4 ascent,descent;
uniform float angle;
varying vec4 flow;
varying vec2 surface;
void main(){
 vec2 p=position.xz;
 flow=vec4(uv,position.y,0.);
 if(position.y>0.){
   float s=sin(angle),c=cos(angle);
   vec2 centreOf=centre.xz;
   float age=0.;
   if(position.y>1.5){
     vec4 pair=position.y>2.5?descent:ascent;
     age=phase-(position.y>2.5?12.14:8.537);
     if(age<-.51||age>4.31){
       gl_Position=vec4(2.,2.,2.,1.);
       return;
     }
     centreOf=.5*(pair.xy+pair.zw);
   }
   p=centreOf+mat2(c,-s,s,c)*position.xz;
   flow=vec4(uv,position.y,age);
 }
 surface=p;
 float clearance=position.y>.5?.026+.019*weather:.009+.012*weather;
 gl_Position=projectionMatrix*viewMatrix*vec4(p.x,seaLevel(p)+clearance,p.y,1.);
}
`
const foamFS=`
uniform float tempo,weather,strike,phase,sunrise;
uniform vec4 collar,ascent,descent;
uniform sampler2D spray;
varying vec4 flow;
varying vec2 surface;
float bell(float x){return exp(-x*x);}
void main(){
 vec2 scroll=surface+vec2(.087,-.071)*tempo;
 vec3 e=texture2D(spray,scroll*.213).rgb-.5;
 vec3 n=texture2D(spray,surface*.459+e.rg*.18+tempo*vec2(-.013,.056)).rgb-.5;
 vec3 b=texture2D(spray,surface*1.37+n.bg*.083).rgb-.5;
 float froth=clamp(.34+1.83*b.b+2.33*n.g+1.72*e.r,0.,1.);
 float scatter=clamp(.21+1.46*n.r+1.74*b.g,0.,1.);
 float op=0.;
 float colour=1.;
 if(flow.z>1.5){
   // A pressure pulse stays on the sea after the tail has gone past it.
   // The two neighbouring vortices wind in opposite directions, distort
   // the wave train and slowly unravel into the prevailing current.
   bool diving=flow.z>2.5;
   vec4 cores=diving?descent:ascent;
   float age=flow.w;
   float a=max(0.,age);
   float energize=smoothstep(-.47,.13,age)*(1.-smoothstep(.37,4.28,age));
   vec2 drift=vec2(.091,-.043)*a;
   float trough=0.,whorl=0.,rim=0.;
   for(int side=0;side<2;side++){
     float signOf=side==0?-1.:1.;
     vec2 centre=side==0?cores.xy:cores.zw;
     vec2 q=surface-centre-drift+e.rg*(.192+.116*a)+.043*n.bg;
     float r=length(q);
     float vel=signOf*(.364+.923*a)/(r*r+.232);
     float c=cos(vel),s=sin(vel);
     vec2 rolled=mat2(c,-s,s,c)*q;
     vec3 grain=texture2D(spray,rolled*.44+centre*.166+n.rg*.153).rgb-.5;
     float textureFoam=smoothstep(-.128,.216,.91*grain.b+.56*grain.r+.61*b.r+.47*n.r);
     float outflow=.307+.833*a+.082*signOf;
     float radius=.471+.234*a+.203*grain.g+.112*n.r;
     float pressure=bell((r-radius)*3.88);
     float loop=bell((r-outflow)*8.33)+.413*bell((r-outflow+.207)*11.03);
     float body=bell(r/(.706+.19*a));
     whorl+=((.611*body+.76*pressure)*textureFoam+.148*body)*energize;
     rim+=(.62*loop+.23*pressure)*energize*(.24+.76*textureFoam);
     trough+=(bell((r-outflow-.096)*8.11)*.764+body*.667)*energize;
   }
   float power=diving?1.12:1.;
   float aeration=(.328*whorl+.797*rim)*power;
   float shade=.474*trough*(.637+.519*scatter);
   float fade=1.-smoothstep(.786,.99,max(abs(flow.x)*.155,abs(flow.y)*.187));
   vec3 frothy=mix(vec3(.22,.347,.44),vec3(.713,.676,.571),sunrise);
   vec3 still=mix(vec3(.008,.067,.115),vec3(.073,.122,.138),sunrise);
   vec3 hue=mix(still,frothy*(.761+.739*froth),aeration/(shade+aeration+.0001));
   hue+=sunrise*vec3(.73,.413,.171)*rim*smoothstep(.156,.328,n.g+.72*b.b);
   float alpha=fade*(aeration+shade);
   if(alpha<.002)discard;
   gl_FragColor=vec4(hue*(1.+.731*strike),clamp(alpha,0.,.72));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   return;
 }else if(flow.z>.5){
   vec2 q=flow.xy+e.gr*.574;
   float r=length(q);
   float begin=smoothstep(8.021,9.487,phase),end=1.-smoothstep(12.57,15.961,phase);
   float ripples=bell((r-(phase-10.231)*.774)*4.57)+.62*bell((r-(phase-11.387)*.971)*5.46);
   float release=smoothstep(11.153,11.995,phase);
   float hole=bell(r*.756);
   float plume=bell(q.y*1.76)*(1.-smoothstep(2.071,2.841,abs(q.x)));
   float crest=bell((r-.515)*3.114);
   float film=bell(r*.554)*release;
   float charge=plume*(.617+.46*scatter)*(.53+.634*release)+.75*hole+.79*crest;
   op=(.42*charge*(froth+.241)+.413*ripples*froth+.21*film*scatter)*begin*end;
   vec2 local=(surface-collar.xz)/vec2(.94,1.07);
   float rim=length(local)+e.b*.336*n.x+.096*b.g;
   float lip=bell((rim-collar.w-.046)*8.137)*(.473+.52*froth);
   op+=1.43*lip*smoothstep(8.887,9.524,phase)*(1.-smoothstep(11.708,12.232,phase));
   colour=.775+.419*scatter;
 }else if(flow.z<-.5){
   // The water zipper follows the actual chord that the sea is cutting.
   float x=flow.x+.198*e.g+.172*n.r+.19*b.b;
   float glint=bell(23.36*x);
   float film=bell((x-.069)*5.417);
   float chafe=bell((x-.219)*9.77)*(.33+.67*scatter);
   float fringe=smoothstep(.019,.349,b.g+n.r+e.b*.617);
   op=flow.y*(.61*glint+.74*film*(.23+froth)+.41*chafe*fringe);
   colour=.654+.834*scatter+.36*glint;
 }else{
   float x=flow.x+.292*e.b+.227*n.g;
   float wake=bell((x-.291)*2.23);
   float foam=bell((x-.044)*5.67)+.287*wake;
   float bubbles=bell((x-.087)*2.256)*scatter;
   float rim=bell((x+.015)*15.39);
   op=(.731*foam*froth+.17*wake*froth+.31*bubbles+.421*rim)*flow.y;
   op*=smoothstep(-.297,-.149,flow.x)*(1.-smoothstep(.67,.976,flow.x));
   colour=.697+.553*scatter;
 }
 if(op<.002)discard;
 vec3 col=mix(vec3(.299,.416,.508),vec3(.261,.393,.514),weather);
 col=mix(col,vec3(.612,.626,.61),sunrise*.669);
 gl_FragColor=vec4((1.+strike)*col*colour,clamp(op,0.,.917));
`+closeFragment
function foamGeometry(lite){
 const n=lite?29:47,m=lite?6:10,patch=lite?24:43
 const positions=[],uv=[],indices=[],range=[]
 const edge=lite?13:21
 function sheet(u,v,place){
  const base=positions.length/3
  for(let i=0;i<=u;i++)for(let j=0;j<=v;j++){
   place(i/u,j/v)
   if(i<u&&j<v){
    const a=base+i*(v+1)+j
    indices.push(a,a+1,a+v+1,a+1,a+v+2,a+v+1)
   }
  }
 }
 for(let side=0;side<2;side++)sheet(n,m,(u,v)=>{positions.push(0,0,0);uv.push(1.28*v-.301,0)})
 for(let i=0;i<2;i++)sheet(edge,5,(u,v)=>{positions.push(0,-1,0);uv.push(1.12*v-.413,0)})
 sheet(patch,patch,(u,v)=>{
  const x=(u-.5)*10,z=(v-.5)*9.13
  positions.push(x,1,z);uv.push(x,z)
 })
 range.push(indices.length)
 for(let k=2;k<=3;k++)sheet(lite?21:34,lite?21:34,(u,v)=>{
  const x=(u-.5)*12.96,z=(v-.5)*10.75
  positions.push(x,k,z);uv.push(x,z)
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2).setUsage(T.DynamicDrawUsage))
 g.setIndex(indices)
 range.push((indices.length-range[0])/2)
 return {g,n,m,range,edge}
}
const sprayVS=`
attribute vec4 seed,spin;
uniform float phase,weather,strike;
uniform vec3 spout[3],direction;
varying vec2 coord,cell;
varying vec4 mist;
varying float jet;
void main(){
 vec4 a=seed,b=spin;
 float alpha=0.,radius=0.,lengthen=1.;
 vec3 p=vec3(0.),velocity=vec3(0.,-1.,0.);
 vec2 corner=uv*2.-1.;
 coord=corner;
 vec3 col=mix(vec3(.687,.837,.907),vec3(.403,.579,.73),weather);
 float theta=6.283185*a.x;
 vec2 ray=vec2(cos(theta),sin(theta));
 jet=0.;
  float start=3.049+.654*pow(a.y,1.283);
  float age=clamp(phase-start,0.,2.42);
  float pair=sign(a.z-.5);
  vec3 lateral=vec3(direction.z,0.,-direction.x);
  float k=(start-3.049)/.654;
  p=mix(mix(spout[0],spout[1],min(1.,2.*k)),spout[2],max(0.,2.*k-1.))+lateral*pair*.087;
  vec2 wind=vec2(.974,.286)*(.547+weather*1.17);
  if(a.w<.49){
    jet=1.;
    float force=(1.-.512*a.y*a.y)*(.621+.514*b.x);
    float h=(1.-exp(-4.143*age))*force;
    float life=(1.147+1.203*b.y);
    float crowd=.936*age+.397*h;
    p.y+=h*3.215-.313*age*age;
    p.xz+=ray*crowd*(.226+.883*b.z)+wind*age*(1.-exp(-2.064*age));
    p.xz+=direction.xz*h*(.31+.237*sin(b.z*5.34));
    p+=lateral*pair*h*.247;
    radius=.078+(.418+.342*b.w)*pow(age,.739);
    lengthen=1.316+.811*exp(-2.96*age);
    alpha=.067*smoothstep(.0,.022,age)*(1.-smoothstep(.164,life,age))*
       (1.-.536*a.y*a.y)/(1.+age*1.138);
    col*=.46+.419*b.y;
    velocity=vec3(ray.x*.803+wind.x,2.167+.218*age,ray.y*.76+wind.y);
  }else{
    vec3 v=vec3(ray.x*1.34*b.w,3.176+4.476*b.z,ray.y*1.34*b.w);
    p+=v*age; p.y-=4.9033*age*age;
    p.xz+=wind*age*age*.345;
    velocity=v;velocity.y-=9.80665*age;
    alpha=smoothstep(.0,.041,age)*(1.-smoothstep(.347,.979,age))*.901;
    radius=.0021+.0061*b.x*b.x;
    lengthen=1.2+.571*abs(velocity.y);col*=1.369;
  }
 cell=corner*(.221+.104*a.y)+seed.zx+.063*vec2(phase,phase*.91);
 mist=vec4(col*(1.+strike*.9),alpha);
 if(alpha<.001){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec4 eye=viewMatrix*vec4(p,1.);
 vec3 world=(viewMatrix*vec4(velocity,0.)).xyz;
 vec2 axis=world.xy-world.z*eye.xy/min(-.02,eye.z);
 axis*=inversesqrt(.0000001+dot(axis,axis));
 eye.xy+=radius*corner.x*vec2(axis.y,-axis.x);
 eye.xy+=axis*radius*lengthen*corner.y;
 gl_Position=projectionMatrix*eye;
}
`
const sprayFS=`
varying vec2 coord,cell;
varying vec4 mist;
varying float jet;
uniform sampler2D spray;
void main(){
 float density=clamp(1.-dot(coord,coord),0.,1.);
 if(jet>.5){
  vec3 e=texture2D(spray,cell).rgb-.5;
  float haze=clamp(.763+3.763*e.b+1.94*e.r,0.,1.3);
  density=smoothstep(.023,.962,density*haze)*haze;
 }
 float a=mist.a*density;
 if(a<.002)discard;
 gl_FragColor=vec4(mist.rgb,a);
`+closeFragment

export function drawWater(group,U,lite,lens,wing,anchor,moisten){
 const phase={value:0}
 const random=prng(500183)
 const direction=new T.Vector3(),centre=new T.Vector3(),collar=new T.Vector4()
 const spout=Array.from({length:3},()=>new T.Vector3())
 const events=[8.537,12.14],marks=[new T.Vector4(),new T.Vector4()]
 function footprint(i){
   wing(c,-1,.647,i?.784:.158)
   wing(tangent,1,.673,i?.819:.18)
   marks[i].set(c.x,c.z,tangent.x,tangent.z)
 }
 const uniforms={...U,phase,centre:{value:centre},angle:{value:0},spout:{value:spout},direction:{value:direction},
   collar:{value:collar},ascent:{value:marks[0]},descent:{value:marks[1]}}
 function make(g,vertexShader,fragmentShader,defines,name,order){
  const m=new T.ShaderMaterial({uniforms,defines,vertexShader,fragmentShader,transparent:true,
    side:T.DoubleSide,depthWrite:false,forceSinglePass:true})
  const part=new T.Mesh(g,m)
  part.name=name;part.frustumCulled=false;part.renderOrder=order
  group.add(part)
  return part
 }
 function particles(count){
   const plane=new T.PlaneGeometry(1,1)
   const g=new T.InstancedBufferGeometry()
   g.setAttribute('position',plane.attributes.position)
   g.setAttribute('uv',plane.attributes.uv)
   g.setIndex(plane.index)
   for(const key of ['seed','spin']){
    const a=new Float32Array(count*4)
    for(let i=0;i<a.length;i++)a[i]=random()
    g.setAttribute(key,new T.InstancedBufferAttribute(a,4))
   }
   g.instanceCount=count
   return make(g,sprayVS,sprayFS,{},'雾柱',7)
 }
 const breath=particles(lite?382:715)
 const {steps,step,map,fall,sample}=cascade(make,uniforms,moisten,swell,closeFragment,lite)
 const {g,n,m,range,edge}=foamGeometry(lite)
 const foam=make(g,foamVS,foamFS,{},'浮沫',4)
 const c=new T.Vector3(),tangent=new T.Vector3()
 const leading=[],trailing=[]
 for(let d=-1;d<=1;d+=2)for(let i=0;i<=edge;i++){
  const u=.212+.78*i/edge
  leading.push(moisten(d,u,0));trailing.push(moisten(d,u,1))
 }
 const stations=Array.from({length:n+1},(_,i)=>{
  const s=lerp(-5.818,6.51,.37*(i/n)+.63*(i/n)**1.747)
  return [s,breadth(s),height(s)]
 })
 function tick(t,p,weather,body){
  phase.value=p
  breath.visible=p>3.049&&p<6.114
  fall.visible=p>8.03&&p<13.44
  foam.visible=p>.676&&p<15.961
  if(fall.visible)map.needsUpdate=true
  if(!foam.visible)return
  const a=uniforms.angle.value=body.rotation.y
  direction.set(Math.sin(a),0,Math.cos(a))
  centre.copy(lens.tail)
  centre.addScaledVector(direction,-.59*Math.max(0,p-11.773))
  if(fall.visible){
   let min=2.724,max=7.184
   for(let j=0;j<6;j++){
    const s=.5*(min+max)
    anchor(c,s)
    if(c.y<level(c.x,c.z,t,weather))min=s
    else max=s
   }
   const s=.5*(min+max)
   anchor(c,s)
   collar.set(c.x,level(c.x,c.z,t,weather),c.z,breadth(s))
  }
  const {position,uv}=g.attributes
  const live=ease((p-.944)/1.176)*(1-ease((p-10.619)/1.861))
  for(let i=0;i<=n;i++){
   const [s,w,h]=stations[i]
   anchor(c,s)
   anchor(tangent,s,1,0).sub(c)
   const head=ease((-s-2)/2.6)
   const curve=ease((-s-5.072)/.746),angle=curve*1.570796
   for(let sign=-1;sign<=1;sign+=2){
     const delta=level(c.x+sign*tangent.x*w,c.z+sign*tangent.z*w,t,weather)-c.y
     const cut=delta/h
     const radius=w*Math.sqrt(Math.max(.002,1-cut*cut))*(1-curve)
     const pressure=live*(1-ease((Math.abs(cut)-.919)/.371))*(.681+.197*head+.111*Math.sin(s*6.3+t*5.38+sign*3.4))
     const spread=.677+.514*head+.131*Math.sin(s*1.443+t*2.153)
     for(let j=0;j<=m;j++){
       const k=((sign<0?0:n+1)+i)*(m+1)+j
       const distance=radius+uv.getX(k)*spread*Math.cos(angle)
       const bow=uv.getX(k)*spread*Math.sin(angle)
       position.setXYZ(k,c.x+sign*distance*tangent.x+bow*direction.x,0,c.z+sign*distance*tangent.z+bow*direction.z)
       uv.setY(k,pressure)
     }
   }
  }
  position.clearUpdateRanges();uv.clearUpdateRanges()
  let livePoints=2*(n+1)*(m+1)
  if(p>=8.026){
    const vigor=ease((p-8.026)/.25)*(1-ease((p-9.067)/.387))+
       ease((p-11.027)/.414)*(1-ease((p-12.658)/.409))
    for(let i=0;i<leading.length;i++){
      let force=0
      if(vigor>.001){
       leading[i](c);trailing[i](tangent)
       const left=c.y-level(c.x,c.z,t,weather)
       const right=tangent.y-level(tangent.x,tangent.z,t,weather)
       const through=left*right<0
       const distance=through?0:Math.min(Math.abs(left),Math.abs(right))
       const mix=through?left/(left-right):Math.abs(left)<Math.abs(right)?0:1
       c.lerp(tangent,mix)
       const trim=(i%(edge+1))/edge
       force=vigor*(1-ease((distance-.039)/.216))*ease(trim*6.13)*ease((1-trim)*7.832)
      }
      for(let j=0;j<=5;j++){
       const k=livePoints+i*6+j
       if(vigor>.001){
         const spread=uv.getX(k)*(.731+.29*force)
         position.setXYZ(k,c.x+spread*direction.x,-1,c.z+spread*direction.z)
       }
       uv.setY(k,force)
      }
    }
    livePoints+=leading.length*6
  }
  position.addUpdateRange(0,3*livePoints);uv.addUpdateRange(0,2*livePoints)
  position.needsUpdate=uv.needsUpdate=true
  g.setDrawRange(0,p<8.026?n*m*12:range[0]+range[1]*(p<11.631?1:2))
 }
 function reset(){breath.visible=fall.visible=foam.visible=false}
 return {sample,steps,step,tick,reset,collar,phase,events,footprint,breathAt(j){spout[j].copy(lens.blow)}}
}
