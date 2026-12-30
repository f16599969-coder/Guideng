import * as T from 'three'
import {clamp,ease,lerp,prng,TAU,angle} from './mechanism.js'
import {pierAzimuth} from './sailing.js'
import {waves} from './buoyancy.js'

// Both the water solver and the material use this survey. The top of each
// chip is projected in basin space, independent of camera or reflections.
export const side=256,width=4.72
const centre=side*.5-.5,scale=side/width
const {sin,cos,abs,min,max}=Math
function survey(position,indices){
 const heights=new Float32Array(side*side).fill(-.234)
 const p=position
 for(let j=0;j<indices.length;j+=3){
   const a=indices[j]*3,b=indices[j+1]*3,c=indices[j+2]*3
   const x=p[a]*scale+centre,z=p[a+2]*scale+centre,y=p[a+1]
   const bx=(p[b]-p[a])*scale,bz=(p[b+2]-p[a+2])*scale
   const cx=(p[c]-p[a])*scale,cz=(p[c+2]-p[a+2])*scale
   const det=bx*cz-bz*cx
   if(det>=-.00001)continue
   const left=Math.ceil(x+min(0,bx,cx)),right=Math.floor(x+max(0,bx,cx))
   const low=Math.ceil(z+min(0,bz,cz)),high=Math.floor(z+max(0,bz,cz))
   for(let v=low;v<=high;v++)for(let u=left;u<=right;u++){
     const s=((u-x)*cz-(v-z)*cx)/det,t=(bx*(v-z)-bz*(u-x))/det
     if(s<0||t<0||s+t>1)continue
     const k=v*side+u
     heights[k]=max(heights[k],y+s*(p[b+1]-y)+t*(p[c+1]-y))
   }
 }
 const data=new Uint8Array(side*side*4)
 const distance=new Float32Array(side*side)
 const a=pierAzimuth,s=sin(a),c=cos(a)
 for(let j=0;j<side;j++)for(let i=0;i<side;i++){
   const k=j*side+i,x=(i-centre)/scale,z=(j-centre)/scale,r2=x*x+z*z
   const cross=abs(c*x+s*z),along=s*x-c*z
   // Wooden pilings are narrow cylinders, not a solid wall across the jetty.
   // They split an incoming ring even when the stern has already stopped.
   let pile=false
   if(along>1.53&&cross<.334){
    pile=(cross-.29)**2+(along-1.593)**2<.029**2||
      (cross-.155)**2+min((along-1.859)**2,(along-2.125)**2)<.031**2
   }
   const basin=r2<.404**2||r2>2.218**2
   const open=!(pile||basin||heights[k]>-.002)
   data[k*4]=open?255:0
   data[k*4+2]=255*clamp((heights[k]+.078)/.109)
   data[k*4+3]=pile?255:basin?146:0
   distance[k]=open?16:0
 }
 const corner=Math.SQRT2
 for(let j=1;j<side-1;j++)for(let i=1;i<side-1;i++){
   const k=j*side+i
   distance[k]=min(distance[k],1+distance[k-1],1+distance[k-side],
     corner+distance[k-side-1],corner+distance[k-side+1])
 }
 for(let j=side-2;j>0;j--)for(let i=side-2;i>0;i--){
   const k=j*side+i
   distance[k]=min(distance[k],1+distance[k+1],1+distance[k+side],
     corner+distance[k+side-1],corner+distance[k+side+1])
   data[k*4+1]=255*clamp(1-distance[k]/8)
 }
 // Cache four no-flow neighbors in the low nibble. A solver step then
 // needs one chart lookup instead of five on the 256 by 256 work grid.
 for(let j=1;j<side-1;j++)for(let i=1;i<side-1;i++){
   const k=(j*side+i)*4
   if(data[k]===0){data[k+3]&=240;continue}
   data[k+3]=(data[k+4]===0?1:0)|(data[k-4]===0?2:0)|
     (data[k+side*4]===0?4:0)|(data[k-side*4]===0?8:0)
 }
 const texture=new T.DataTexture(data,side,side)
 texture.minFilter=texture.magFilter=T.LinearFilter
 texture.needsUpdate=true
 return texture
}

// Reuse only the sampling directions, never a finished boulder. A smooth
// intersection of independently cleaved planes gives a weathered arris.
function sampling(detail){
 const shape=new T.IcosahedronGeometry(1,detail)
 const p=shape.attributes.position,indices=[],directions=[],known=new Map()
 for(let j=0;j<p.count;j++){
   const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
   const key=Math.round(x*1000)+Math.round(y*1000)*2048+Math.round(z*1000)*4194304
   if(!known.has(key)){known.set(key,directions.length/3);directions.push(x,y,z)}
   indices.push(known.get(key))
 }
 shape.dispose()
 return {directions,indices}
}
const directions=new Map()
function rays(n){
 if(!directions.has(n))directions.set(n,sampling(n))
 return directions.get(n)
}
export function cutShelf(lite){
 const random=prng(469881),weathering=prng(8118)
 const pos=[],idx=[],seams=[],pigment=[]
 const azimuth=Math.PI-pierAzimuth
 function stone(x,z,heading,w,h,d,immersion,detail,tint){
  const r=random
  const {directions,indices}=rays(lite?max(0,detail-1):detail)
  const index=pos.length/3
  const c=cos(heading),s=sin(heading),round=.023+r()*.134
  const planes=[],sides=Math.floor(5+r()*3)
  const shear=(weathering()-.5)*.49,broken=weathering()>.35
  for(let i=0;i<sides;i++){
   const angle=(i+r()*.379)*TAU/sides,m=.725+r()*.511
   planes.push(m*cos(angle),r()*.481-.181,m*sin(angle))
  }
  // The upper two cuts meet in a ridge, while the lower plane is submerged.
  const tilt=(r()-.5)*.817,lean=(r()-.5)*.586
  planes.push(tilt,.961,lean,-tilt*.63,1.024,-lean*.71,0,-1,0)
  for(let i=0;i<6;i++){
   const a=i*TAU/6+r()*.237
   planes.push(.714*cos(a),.361+r()*.436,.714*sin(a))
  }
  const cleave=r()*.842-.536,slant=r()*.843-.387,seed=r(),iron=r()
  const warmth=clamp(tint+.153*(r()-.5))
  const gray=.636+.719*r(),profile=.726+.327*r()
  const red=gray*lerp(.104,.172,warmth),green=gray*lerp(.124,.124,warmth),blue=gray*lerp(.144,.097,warmth)
  for(let j=0;j<directions.length;j+=3){
   const a=directions[j],b=directions[j+1],f=directions[j+2]
   let m=.602
   for(let k=0;k<planes.length;k+=3){
    const dot=planes[k]*a+planes[k+1]*b+planes[k+2]*f
    const t=max(0,round-abs(m-dot))
    m=max(m,dot)+t*t/(4*round)
   }
   const crack=a+slant*f+.243*b-cleave+.044*sin(8.52*b+seed*14.)
   const seam=Math.exp(-crack*crack*42.)
   const relief=.053*sin(8.341*a+5.647*f+iron*11)*cos(6.315*b+3.1*f)+.027*sin(14.4*b+8.3*f)
   const radius=(1+relief-(broken?.121:.034)*seam)/m
   const dx=w*(a+shear*b)*radius,dz=d*f*radius
   const y=h*((b*radius-.059*seam)*profile-immersion)
   const px=x+dx*c+dz*s,pz=z-dx*s+dz*c
   pos.push(px,y,pz)
   // Per-vertex cavity shadow and rusty bedding are encoded once. Keep
   // a consistent local orientation inside each chip under the moving lamp.
   const ao=(.74+.26*ease((y+.018)/.048))*(1-.31*seam)
   pigment.push(red*ao,green*ao,blue*ao)
   seams.push(crack,seed,iron,broken?1:0)
  }
  for(let i=0;i<indices.length;i++)idx.push(index+indices[i])
 }
 function around(a,r,w,h,d,immersion,detail,tint,turn){
   stone(sin(a)*r,cos(a)*r,a+turn,w,h,d,immersion,detail,tint)
 }
 // The tower sits on a split platform. Leave a landing in front of its
 // last stair and place progressively smaller fragments beyond the slab.
 for(let i=0;i<16;i++){
   const a=.389+(TAU-.778)*(i+random()*.267)/15.267
   const w=.067+random()*.099,r=.405+.073*random()
   const h=.067+random()*.101,tint=random()**2*.814
   around(a,r,w,h,.095+random()*.061,.231+random()*.286,3,tint,(random()-.5)*1.139)
   const branches=1+Math.floor(3*random())
   for(let j=0;j<branches;j++){
    const delta=.014+random()*.055
    around(a+.24*(random()-.5),r+.087+random()*.039,delta*1.08,delta*.941,delta*.718,.19+random()*.47,delta>.049?2:1,tint,(random()-.5)*1.77)
   }
 }
 for(const sign of [-1,1]){
   around(sign*.311,.469,.051,.076,.093,.314,3,.173,sign*.319)
   around(sign*.304,.577,.041,.048,.055,.458,2,.21,sign*1.414)
   around(sign*.259,.609,.022,.023,.032,.504,1,.38,sign*1.11)
 }
 function shoal(a,count,amount){
   const w=(.061+random()*.043)*amount,h=(.048+random()*.049)*amount
   const tint=random()**2*.866,r=2.109+random()*.026
   around(a,r,w,h,w*.832,.284+random()*.219,3,tint,(random()-.5)*.728)
   for(let i=0;i<count;i++){
    const left=i%2?-1:1,radius=(.026+random()*.041)*amount
    const gap=(.034+.026*random()+i*.011)*left
    around(a+gap,r-.079+random()*.125,radius*(.93+random()*.439),radius*(.69+random()*.552),
      radius*.774,.29+random()*.329,radius>.043?2:1,tint,(random()-.5)*1.979)
   }
 }
 for(const sign of [-1,1]){
   shoal(azimuth+.193*sign,5,1.117)
   shoal(azimuth+.298*sign,4,.772)
   shoal(azimuth+.544*sign,3,.881)
 }
 for(let i=0;i<19;i++){
   const a=TAU*(i+random()*.75)/19
   if(abs(angle(a-azimuth))<.639||abs(angle(a))<.18)continue
   shoal(a,1+Math.floor(random()*4),.72+.299*random())
 }
 stone(.006,.503,.062,.128,.038,.087,.417,3,.573)
 stone(.079,.544,.766,.057,.033,.064,.563,2,.192)
 // The last tread stands .013 above the pool. Dress a wedge of bedding
 // beneath the staircase, then land its outer edge in two tide-worn chips.
 const foot=pos.length
 stone(.002,.46,.007,.114,.141,.119,.138,5,.293)
 for(let i=foot;i<pos.length;i+=3){
   const x=pos[i],z=pos[i+2]
   pos[i]=clamp(x,-.089,.089)+.0011*cos(z*114)
   pos[i+1]=min(pos[i+1],.016+.628*(.547-z))-.0014*sin(133.9*x+79.4*z)
 }
 stone(-.044,.562,1.82,.052,.033,.077,.462,2,.451)
 stone(-.112,.577,.34,.025,.021,.029,.377,1,.192)
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(pigment,3))
 geometry.setAttribute('seam',new T.Float32BufferAttribute(seams,4))
 geometry.setIndex(idx)
 geometry.computeVertexNormals()
 geometry.computeBoundingSphere()
 return {geometry,chart:survey(pos,idx)}
}

const tide=`
uniform sampler2D basin;
uniform float t;
const float PI2=6.283185307;
void wave(vec2 p,vec2 dir,float period,float height,float offset,inout vec3 w){
 float k=PI2/period;
 float q=dot(p,dir)*k-t*sqrt(.67*k)+offset;
 w.z+=height*sin(q);
}
float depthAt(vec2 p){
 vec3 w=vec3(0.);
 ${waves}
 float d=length(p);
 float strength=(1.-smoothstep(2.03,2.211,d))*smoothstep(.25,.62,d);
 float h=texture2D(basin,p/4.72+.5).r;
 #if PACKED == 1
  h=(h-128./255.)*.053;
 #endif
 return w.z*strength+h;
}
`
const attributes='varying vec4 fault; varying vec4 mineral;\n'
const pigment=`
 // Use the same mineral spectrum in two non-aligned projections. Each stone
 // has a different fracture plane, cleavage and iron content. Derivatives
 // suppress veins thinner than a pixel before they alias in the reflection.
 vec3 pp=mineral.xyz;
 vec2 bedding=pp.xz+vec2(.68,-.415)*pp.y;
 vec2 section=vec2(pp.x-.398*pp.z,pp.y+.263*pp.z);
 vec3 coast=texture2D(grain,bedding*2.348+fault.yz).rgb-.5;
 vec3 grit=texture2D(grain,section*5.794+fault.zy+.065*coast.xy).rgb-.5;
 vec3 chip=texture2D(grain,bedding*14.35+fault.zy+.083*grit.zy).rgb-.5;
 float pits=texture2D(grain,section*24.343+fault.yz+.023*chip.rg).b-.5;
 float salt=clamp(1.39*coast.r+1.85*grit.b+1.44*chip.g+.74*pits,0.,1.);
 float oxide=smoothstep(.03,.251,coast.b+grit.g*.529+.135*fault.z-.061);
 float layer=dot(pp,vec3(71.-134.*fault.z,157.,96.-153.*fault.y))+6.283*fault.z+2.41*coast.g+1.61*grit.b;
 float coarse=sin(layer);
 float feldspar=(1.-smoothstep(.072,.457,abs(coarse)))*(1.-smoothstep(.316,1.391,fwidth(layer)));
 float fracture=fault.x+.073*coast.g+.123*grit.b+.067*chip.r;
 float softness=clamp(fwidth(fracture),.003,.4);
 float joint=(1.-smoothstep(.006,.033+softness,abs(fracture)))*(.157+.843*fault.w);
 float edge=fault.w*(1.-smoothstep(.007,.039+softness,abs(fracture-.068)))*(1.-smoothstep(.025,.176,softness));
 float granular=clamp(.947+.717*coast.b+.76*grit.g+.63*chip.r+.423*pits+.338*salt,.384,1.653);
 // High tide stains the stone. A much narrower reflective film follows
 // the instantaneous level of the simulated water, including user ripples.
 float clear=pp.y-mineral.w+.00643*grit.g;
 float line=1.-smoothstep(.0006,.0041+fwidth(clear),abs(clear));
 float wet=1.-smoothstep(.003,.034,clear+.021*coast.b+.008*chip.g);
 float algae=(1.-smoothstep(.012,.029,abs(pp.y-.008)))*smoothstep(.014,.279,coast.g+.79*grit.r+.47*chip.b);
 float saltRim=(1.-smoothstep(.0019,.009,abs(pp.y-.031-.016*coast.r)))*salt;
 vec3 stone=diffuseColor.rgb*granular*(.963+.097*coarse);
 // Small colonies only in the splash zone. The rings are filtered to
 // suppress moire at ordinary playing distance and in the mirror.
 vec2 island=vec2(.727*pp.x+.44*pp.y+.813*pp.z,pp.y+.69*pp.z-.471*pp.x)*152.;
 vec2 grid=fract(island)-.5;
 vec2 pitch=vec2(dot(floor(island),vec2(.61,.32)),dot(floor(island),vec2(.34,.69)));
 vec2 jitter=fract(pitch*pitch*.742+fault.z);
 float radial=length(grid-.366*(jitter-.5));
 float catchment=smoothstep(.082,.213,coast.g+.62*grit.b+.073*jitter.x)*(1.-smoothstep(.011,.026,abs(pp.y-.018)));
 float shell=catchment*(1.-smoothstep(.244,.47,fwidth(island.y)+fwidth(island.x)));
 float calcite=(1.-smoothstep(.071,.176,abs(radial-(.137+.078*jitter.y))))*shell;
 stone=mix(stone,stone*vec3(1.346,1.04,.769),oxide*.716);
 stone+=vec3(.119,.108,.091)*(saltRim+.389*feldspar+.68*edge);
 stone*=1.-.71*joint;
 stone*=mix(vec3(1.),vec3(.422,.473,.547),wet);
 stone=mix(stone,vec3(.071,.093,.047)*granular,.59*algae);
 stone+=vec3(.093,.121,.13)*line*(.337+.893*salt);
 stone=mix(stone,vec3(.617,.502,.364)*(.77+.311*salt),calcite*.766);
 diffuseColor.rgb=stone;
 float summit=coast.b*.00342+grit.g*.00216+chip.b*.00111+.00042*pits
    +.00019*edge+.000167*feldspar-.00082*joint-.00047*algae+.00093*calcite;
`
const relief=`
 vec3 dxStone=dFdx(-vViewPosition),dyStone=dFdy(-vViewPosition);
 vec3 ex=cross(dyStone,normal),ey=cross(normal,dxStone);
 float cellArea=dot(ex,dxStone);
 vec3 slope=(ex*dFdx(summit)+ey*dFdy(summit))*sign(cellArea)/max(.000000001,abs(cellArea));
 vec3 faceNormal=normalize(cross(dxStone,dyStone));
 normal=normalize(mix(normal,faceNormal,.205+.11*fault.y)-slope*inversesqrt(1.+7.13*dot(slope,slope)));
`
export function shoreRocks(parent,layer,water){
 const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.59,metalness:.021,vertexColors:true,envMapIntensity:1.18})
 m.defines={...m.defines,PACKED:water.surface.material.defines.PACKED}
 m.onBeforeCompile=shader=>{
   shader.uniforms.t=water.u.t
   shader.uniforms.basin=water.u.basin
   shader.uniforms.grain=water.u.bath
   shader.vertexShader='attribute vec4 seam;\n'+attributes+tide+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     fault=seam;
     mineral=vec4(position,depthAt(position.xz));
   `)
   shader.fragmentShader='uniform sampler2D grain;\n'+attributes+shader.fragmentShader
     .replace('#include <color_fragment>','#include <color_fragment>\n'+pigment)
     .replace('#include <roughnessmap_fragment>',`
       #include <roughnessmap_fragment>
       roughnessFactor=clamp(mix(.688,.252,wet)+.144*grit.b+.149*chip.y+.101*joint-.075*line+.117*algae,.133,.877);
     `)
     .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+relief)
 }
 const rocks=new T.Mesh(layer.geometry,m)
 rocks.name='潮岩 · 玄武岩和铁质碎屑'
 rocks.receiveShadow=rocks.castShadow=true
 rocks.userData.dynamic=true
 parent.add(rocks)
 return rocks
}
