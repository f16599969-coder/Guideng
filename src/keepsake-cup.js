import * as T from 'three'
import {group,mesh,lathe,wire,ball,material} from './workshop.js'
import {weld} from './batch.js'

// Thin rolled enamelware. The meniscus and the inside return are part of
// the same opaque batch as the cup. A faint tide mark remains from the last refill.
const glaze=`
 vec3 P=potLocal;
 vec2 uv0=P.xy+P.z*vec2(-.458,.323);
 vec3 pool=texture2D(oxide,uv0*.761).rgb-.5;
 vec3 pore=texture2D(oxide,uv0*3.827+.021*pool.bg).rgb-.5;
 vec3 grit=texture2D(oxide,uv0*8.327+.013*pore.gr).rgb-.5;
 float h=P.y,rad=length(P.xz);
 float rough=.33,metal=.083;
 if(inTea>.5){
   float rim=smoothstep(.391,.617,rad);
   float fleck=smoothstep(.233,.426,pore.r+grit.b);
   diffuseColor.rgb=mix(vec3(.042,.008,.001),vec3(.213,.044,.005),rim*rim);
   diffuseColor.rgb+=vec3(.049,.032,.003)*fleck*rim;
   rough=.098+.033*pore.g;
 }else{
   float front=1.-smoothstep(.624,.631,rad);
   float inner=front*smoothstep(.747,.939,h);
   float edge=1.-smoothstep(.004,.066,min(abs(h-1.131),abs(h-.035)));
   float tint=1.-smoothstep(.0,.0044,abs(h-1.039-.0021*pool.g)-.007);
   float blue=max(tint,smoothstep(1.075,1.082,h+.006*pore.r));
   float crack=.886*pool.b+.713*pore.g+.56*grit.r;
   float chip=smoothstep(.223,.299,crack+.296*edge-.259);
   float rust=smoothstep(.158,.228,crack+.296*edge-.259);
   float stain=1.-smoothstep(.003,.038,abs(h-.948-.041*pore.g)-.014*grit.r);
   vec3 ivory=vec3(.645,.677,.571);
   ivory*=.947+.104*pool.b+.096*pore.b+.103*grit.b;
   vec3 enamel=mix(ivory,vec3(.012,.053,.076)*(.91+.359*pore.g),blue);
   enamel*=1.-.447*(1.-smoothstep(.024,.098,h));
   enamel*=1.-.229*inner;
   enamel=mix(enamel,vec3(.24,.081,.021),.648*inner*stain);
   float spill=abs(P.x-.17+.017*pool.b+.006*pore.r);
   float trail=(1.-smoothstep(.011,.023,spill))*smoothstep(.589,.87,h)*step(.0,P.z);
   enamel*=1.-trail*vec3(.031,.084,.12);
   enamel=mix(enamel,vec3(.222,.083,.017),.789*rust);
   diffuseColor.rgb=mix(enamel,vec3(.052,.043,.033),chip);
   rough=.281+.161*pool.b+.131*pore.r+.103*grit.g+.098*inner+.255*rust;
   metal+=.651*chip;
 }
`
function enamel(M){
 const m=material(0xffffff)
 m.envMapIntensity=.627
 m.name='Keeper • blue rim and black tea'
 m.onBeforeCompile=s=>{
   s.uniforms.oxide={value:M.spectrum}
   const vary='varying vec3 potLocal;varying float inTea;\n'
   s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npotLocal=position;inTea=step(1.25,uv.y);')
   s.fragmentShader=vary+'uniform sampler2D oxide;\n'+s.fragmentShader
     .replace('#include <color_fragment>',glaze)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=rough;')
     .replace('#include <metalnessmap_fragment>','float metalnessFactor=metal;')
 }
 m.customProgramCacheKey=()=> 'keeper-tea'
 return m
}

// A darkened ring left at the previous position and a short plume above
// the tea share one submission. Rise and cross-draft are in desk space;
// only the width of the mist is oriented towards the eye.
const steamVS=`
uniform float t;
varying vec3 coord;
void main(){
 vec3 q=position;
 coord=position;
 if(position.y>.5){
    float age=position.y-.914;
    vec2 right=vec2(modelViewMatrix[0].x,modelViewMatrix[2].x);
    right*=inversesqrt(max(.0001,dot(right,right)));
    float bend=age*(.074+.094*sin(t*.563-age*3.832));
    q.xz=vec2(-bend,.052*sin(t*.711+age*3.831)*age)+right*position.x;
 }
 gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
}`
const steamFS=`
uniform float t;
uniform sampler2D speckle;
varying vec3 coord;
void main(){
 vec3 color;
 float alpha;
 if(coord.y<.5){
   vec2 v=coord.xz,trail=v-vec2(-.195,.582);
   float radius=length(v),old=length(trail);
   vec3 spill=texture2D(speckle,v*.783).rgb-.5;
   float outer=abs(old-.564+.019*spill.b+.006*spill.r);
   float edge=1.-smoothstep(.001,.023+fwidth(outer),outer-.012*spill.r);
   float ring=edge*smoothstep(-.258,.096,.931*spill.b+.039+spill.r*.319);
   float footprint=1.-smoothstep(.531,.841,radius);
   float crease=1.-smoothstep(.508,.632,radius);
   color=vec3(.041,.011,.002);
   alpha=max(.423*ring,.435*footprint+.417*crease);
 }else{
   float y=coord.y-.911,x=coord.x;
   vec2 q=vec2(x,y-.339*t);
   vec3 lift=textureLod(speckle,q*vec2(.173,.091)+vec2(.023*t,.003*t),2.4).rgb-.5;
   vec3 curl=textureLod(speckle,q*vec2(.121,.072)+lift.gb*.007,3.7).rgb-.5;
   float drift=.062*sin(7.13*y-2.23*t)+.094*sin(3.59*y-1.28*t);
   float vein=x+.356*curl.g+.116*lift.b+drift;
   float a=(vein+.061)/(.091+.096*y);
   float b=(x-.073+.247*curl.b+.101*lift.g-.83*drift)/(.049+.072*y);
   float flow=clamp(.695+2.061*curl.b+1.532*lift.g,.06,1.56);
   float d=smoothstep(.0,.238,y)*(1.-smoothstep(.438,1.589,y));
   color=vec3(.831,.789,.671);
   alpha=clamp((.079*exp(-1.571*a*a)+.052*exp(-1.35*b*b))*d*flow,.0,.108)*(1.-smoothstep(.38,.52,abs(x)));
 }
 gl_FragColor=vec4(color,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
function cupMark(g,M){
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute([
  -1.02,.001,-.94,-1.02,.001,1.312,1.02,.001,1.312,1.02,.001,-.94,
  -.531,.913,0,.531,.913,0,.531,2.562,0,-.531,2.562,0
 ],3))
 geometry.setIndex([0,1,2,0,2,3,4,5,6,4,6,7])
 const t={value:0}
 const mat=new T.ShaderMaterial({name:'Keeper • warmth',uniforms:{t,speckle:{value:M.spectrum}},
    vertexShader:steamVS,fragmentShader:steamFS,depthWrite:false,transparent:true,
    side:T.DoubleSide,forceSinglePass:true})
 const mist=mesh(g,geometry,mat);mist.renderOrder=2
 return t
}

export function keeperTea(world,M){
 const mug=group(world,-5.953,-.003,-2.977)
 mug.scale.setScalar(.883)
 mug.rotation.y=.49
 const m=enamel(M)
 lathe(mug,m,[[.001,.019],[.443,.019],[.486,.003],[.557,.003],
  [.589,.016],[.609,.037],[.613,.063],[.645,1.058],
  [.651,1.086],[.668,1.101],[.669,1.116],[.664,1.128],
  [.641,1.136],[.631,1.131],[.622,1.099],
  [.593,.105],[.576,.078],[.517,.056],[.001,.056]],0,52)
 const tea=lathe(mug,m,[[.624,.929],[.614,.917],[.601,.912],[.489,.912],[.0001,.912]],0,52)
 const a=tea.geometry.attributes.uv
 for(let i=0;i<a.count;i++)a.setY(i,a.getY(i)+2)
 const handle=wire(mug,m,[[-.645,.954,0],[-.825,.978,0],[-.972,.923,0],
    [-1.024,.761,0],[-.964,.514,0],[-.817,.358,0],[-.628,.308,0]],.031,23,8)
 handle.scale.z=2.271
 for(const h of [.307,.951])ball(mug,m,.054,h>.6?-.652:-.636,h,0,10).scale.set(.523,1.238,1.436)
 for(let j=0;j<5;j++){
   const a=1.361+j*.036+.016*Math.sin(j*5.36),r=.611-.009*Math.cos(j*.763)
   const bubble=mesh(mug,new T.SphereGeometry(.008+.0041*Math.sin(j*1.429),6,3,0,Math.PI*2,0,Math.PI*.57),m,Math.sin(a)*r,.915,Math.cos(a)*r)
   const q=bubble.geometry.attributes.uv
   for(let i=0;i<q.count;i++)q.setY(i,q.getY(i)+2)
 }
 weld(mug)
 mug.userData.dynamic=true
 const clock=cupMark(mug,M)
 return t=>{clock.value=t}
}
