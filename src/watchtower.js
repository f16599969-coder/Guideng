// The optical centre must match the surveyed site, independent of the
// dimensions used by the tabletop instrument. Measures below are metres.
import * as T from 'three'
import {TAU,clamp} from './mechanism.js'
import {group,mesh,material,dynamic,glow,v} from './workshop.js'
import {imageAsset} from './scans.js'
import {shaft} from './beacon.js'

const scale=13.13,PI=Math.PI,half=PI/2
const {sin,cos,atan2,hypot,abs,max}=Math
export const wallTop=15.78
export const widthAt=h=>2.33+1.29*Math.pow(max(0,1-h/14.33),1.54)+.243*Math.exp(-.772*(h-1.688))
// Angles are clockwise from the landing side when viewed from above.
// Both the openings and their runoff use this single survey.
export const openings=[
 [0,1.68,1.223,2.123],
 [1.493,4.727,.832,1.27],[-1.713,4.727,.841,1.27],
 [-.379,7.343,.854,1.325],[2.412,7.343,.744,1.32],
 [-2.13,9.473,.778,1.272],
 [.562,11.792,.795,1.28],[-2.862,11.792,.779,1.28]
]

let loaded=null,bake=null,geometry=null,lite=false
const compactMap=()=>lite
// Assemble fixed sections a few milliseconds at a time while the charts
// and the other sea assets are decoding. Keep the renderer untouched.
function blueprint(){
 const f=forge(),w=forge(),vane=forge(),out={}
 return {out,jobs:[
  ()=>{out.wall=shell()},
  ()=>landing(f,w),
  ()=>reveals(f,w),
  ()=>walkway(f),
  ()=>lantern(f),
  ()=>dome(f,vane),
  ()=>{out.main=f.pack();out.vane=vane.pack();out.windows=w.pack()}
 ]}
}
function fixedParts(){
 if(!geometry){
   const {out,jobs}=blueprint()
   for(const job of jobs)job()
   geometry=out
 }
 return geometry
}
async function sections(){
 if(geometry)return geometry
 const {out,jobs}=blueprint()
 for(const task of jobs){
   if(typeof requestAnimationFrame==='function')await new Promise(resolve=>requestAnimationFrame(resolve))
   task()
 }
 geometry??=out
 return geometry
}
export function primeTower(compact=globalThis.matchMedia?.('(any-pointer:coarse)')?.matches??false){
 if(bake)return bake
 lite=!!compact
 const charts=Promise.all([imageAsset('tower-skin',true,true),imageAsset('tower-relief',false,true)])
 bake=Promise.all([charts,sections()]).then(([p])=>{
  for(const [index,t] of p.entries()){
    t.wrapS=T.RepeatWrapping
    if(compact){
     // Mobile cameras never frame individual pieces of mortar. A half-size
     // unpack leaves the same texture budget as the old canvas tower.
     const c=document.createElement('canvas')
     c.width=index?640:896;c.height=c.width*.75
     const ctx=c.getContext('2d',{alpha:false})
     ctx.imageSmoothingQuality='high'
     ctx.drawImage(t.image,0,0,c.width,c.height)
     t.image=c;t.anisotropy=2;t.needsUpdate=true
    }
  }
  loaded=p
  return p
 }).catch(err=>{bake=null;throw err})
 return bake
}

// Hand cut granite, iron and copper fittings are indexed directly instead
// of creating an object for every post, fastener and glazing bar.
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],O=[0,0,0]
const delta=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>{const k=1/(hypot(...a)||1);return [a[0]*k,a[1]*k,a[2]*k]}
const at=(r,a,h)=>[r*sin(a),h,r*cos(a)]
const color=(hex,r=.52,m=.77)=>[...new T.Color(hex).toArray(),r,m]
const coal=color(0x22292a,.521,.58),iron=color(0x455154,.491,.67),black=color(0x121814,.382,.43)
const bronze=color(0xb47748,.474,.83),bright=color(0xf4bc78,.287,.82),pewter=color(0xb6b5a0,.425,.76)
const oxide=color(0x56807b,.598,.569),green=color(0x233f41,.473,.42),salt=color(0xbfb6a1,.788,.06)
const rock=color(0x979387,.823,.019),ash=color(0x706f67,.862,.021)
const night=color(0x443b32,.54,.31)
const grain=(s,k)=>[s[0]*k,s[1]*k,s[2]*k,s[3],s[4]]
function fittingsMaterial(M){
 const m=M.brass.clone()
 m.name='Wet bronze, bare iron and stone'
 m.vertexColors=true;m.color.set(0xffffff)
 m.metalness=m.roughness=1
 m.normalScale.set(.368,.368)
 m.onBeforeCompile=shader=>{
   shader.vertexShader='attribute vec2 finish; varying vec2 vFinish;varying vec4 vPortico;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     vFinish=finish;
     vPortico.xyz=vec3(.0,3.661,3.862)-position;
     vPortico.w=dot(normal,vPortico.xyz);
   `)
   shader.fragmentShader='varying vec2 vFinish; varying vec4 vPortico;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor *=vFinish.x;').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor *=vFinish.y;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     float range2=max(.004,dot(vPortico.xyz,vPortico.xyz));
     float lit=(.191+.81*max(0.,vPortico.w*inversesqrt(range2)))*(.61-.61*smoothstep(.33,2.65,range2));
     totalEmissiveRadiance+=vec3(1.,.537,.261)*diffuseColor.rgb*(lit/(.062+range2));
   `)
 }
 return m
}
function mount(parent,g,m,name){
 const o=dynamic(mesh(parent,g,m));o.name=name
 return o
}
function forge(parent,m,name){
 const positions=[],normals=[],tint=[],finish=[],coords=[],indices=[],lite=compactMap()
 let cs=1,sn=0,x0=0,y0=0,z0=0
 function frame(a=0,h=0,d=0,lateral=0){
  cs=cos(a);sn=sin(a);x0=sn*d+cs*lateral;z0=cs*d-sn*lateral;y0=h
 }
 function vertex(x,y,z,nx,ny,nz,u,w,c){
   positions.push(x0+x*cs+z*sn,y0+y,z0+z*cs-x*sn)
   normals.push(nx*cs+nz*sn,ny,nz*cs-nx*sn)
   coords.push(u,w)
   tint.push(c[0],c[1],c[2]);finish.push(c[3],c[4])
 }
 function panel(c,a,b,e,d,u=1,w=1){
   const p=positions.length/3,n=unit(cross(delta(b,a),delta(d,a)))
   vertex(...a,...n,0,0,c);vertex(...b,...n,u,0,c)
   vertex(...e,...n,u,w,c);vertex(...d,...n,0,w,c)
   indices.push(p,p+1,p+2,p,p+2,p+3)
 }
 function block(c,x,y,z,w,h,d,angle=0,roll=0){
   const ca=cos(angle),sa=sin(angle),cb=cos(roll),sb=sin(roll)
   const p=(i,j,k)=>{
     const u=(w*i*cb-h*j*sb)*.5
     return [x+u*ca+k*sa*d*.5,y+(w*i*sb+h*j*cb)*.5,z-u*sa+k*ca*d*.5]
   }
   const a=p(-1,-1,1),b=p(1,-1,1),e=p(1,1,1),f=p(-1,1,1)
   const g=p(-1,-1,-1),i=p(1,-1,-1),j=p(1,1,-1),k=p(-1,1,-1)
   panel(c,a,b,e,f,w,h);panel(c,i,g,k,j,w,h)
   panel(c,b,i,j,e,d,h);panel(c,g,a,f,k,d,h)
   panel(c,f,e,j,k,w,d);panel(c,g,i,b,a,w,d)
 }
 // A ring with an unshared edge at each profile kink. UV length is measured
 // around the circumference rather than stretched equally on every part.
 function turn(c,profile,n=48,start=0,end=TAU,origin=O,right=X,up=Y,forward=Z){
   if(lite){
     // Keep the chamber facets and the meshing teeth at their designed
     // angles. Only the circular stock takes fewer radial subdivisions.
     if(n>=30)n=Math.ceil(n*.64)
     else if(n>5&&n<10)n=5
   }
   const ca=[],sa=[]
   for(let i=0;i<=n;i++){let a=start+(end-start)*i/n;sa.push(sin(a));ca.push(cos(a))}
   let w=0
   for(let j=1;j<profile.length;j++){
     const [r,h]=profile[j-1],[s,d]=profile[j]
     const ll=hypot(s-r,d-h)||1,ny=(r-s)/ll,scale=(d-h)/ll
     const length=(r+s)*.5*(end-start)
     const first=positions.length/3
     for(let i=0;i<=n;i++){
       const x=right[0]*sa[i]+forward[0]*ca[i],y=right[1]*sa[i]+forward[1]*ca[i],z=right[2]*sa[i]+forward[2]*ca[i]
       const nx=x*scale+up[0]*ny,vy=y*scale+up[1]*ny,nz=z*scale+up[2]*ny
       const u=length*i/n
       vertex(origin[0]+r*x+h*up[0],origin[1]+r*y+h*up[1],origin[2]+r*z+h*up[2],nx,vy,nz,u,w,c)
       vertex(origin[0]+s*x+d*up[0],origin[1]+s*y+d*up[1],origin[2]+s*z+d*up[2],nx,vy,nz,u,w+ll,c)
       if(i>0){
        const k=first+2*(i-1)
        if(r>0)indices.push(k,k+2,k+1)
        if(s>0)indices.push(k+2,k+3,k+1)
       }
     }
     w+=ll
   }
 }
 function bar(c,p,q,r=.031,n=6,caps=false,s=r){
   const vec=delta(q,p),len=hypot(...vec)
   if(len<1e-6)return
   const y=unit(vec),x=unit(cross(y,abs(y[2])<.948?Z:X)),z=cross(x,y)
   turn(c,caps?[[0,0],[r,0],[s,len],[0,len]]:[[r,0],[s,len]],n,0,TAU,p,x,y,z)
 }
 function pack(){
   const g=new T.BufferGeometry()
   for(const [key,b,k] of [['position',positions,3],['normal',normals,3],['uv',coords,2],['color',tint,3],['finish',finish,2]])g.setAttribute(key,new T.Float32BufferAttribute(b,k))
   g.setIndex(indices);g.computeBoundingSphere()
   return g
 }
 return {frame,block,bar,turn,panel,pack,build:()=>mount(parent,pack(),m,name)}
}
function shell(){
 // The two splayed edges of the reveals are independent of the window
 // frames. Every opening removes real triangles, also in the shadow map.
 let A=[-PI,PI],H=[.527,1.14,1.65,1.72,2.347,3.129,4.138,5.93,6.68,8.6,10.221,11.948,13.842,14.046]
 const holes=openings.map(([a,y,w,h],i)=>{
   const dw=Math.asin((w*.5+.036)/widthAt(y+h*.5))
   const top=y+h+(i===0?.31:.045)
   A.push(a-dw,a+dw);H.push(y-.024,top)
   return [a-dw,a+dw,y-.024,top]
 })
 const columns=compactMap()?56:96
 for(let i=1;i<columns;i++)A.push(i*TAU/columns-PI)
 A.sort((a,b)=>a-b);H=[...new Set(H)].sort((a,b)=>a-b)
 const p=[],n=[],uv=[],indices=[]
 for(let j=0;j<H.length;j++){
  const h=H[j],r=widthAt(h),slope=(widthAt(h-.001)-widthAt(h+.001))*500
  const normal=1/hypot(slope,1)
  for(let i=0;i<A.length;i++){
   const a=A[i],x=sin(a),z=cos(a)
   p.push(x*r,h,z*r)
   n.push(x*normal,slope*normal,z*normal)
   uv.push(.5+a/TAU,h/wallTop)
   if(!i||!j)continue
   const t=(h+H[j-1])*.5,b=(a+A[i-1])*.5
   if(holes.some(([l,u,d,f])=>b>l&&b<u&&t>d&&t<f))continue
   const k=j*A.length+i
   indices.push(k-A.length-1,k-A.length,k-1,k-A.length,k,k-1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices);g.computeBoundingSphere()
 return g
}
function masonry(parent,g){
 const stone=material(0xffffff,.586,.017)
 stone.name='Salt-washed ashlar'
 function skin([map,bump]){
   stone.map=map;stone.normalMap=bump;stone.normalScale.set(.881,.881)
   stone.needsUpdate=true
 }
 if(loaded)skin(loaded)
 else primeTower().then(skin).catch(()=>stone.color.set(0xcebc9a))
 const tower=dynamic(mesh(parent,g,stone));tower.name='Battered masonry with cut-through reveals'
 return tower
}

const left=[-1,0,0]
function landing(f,w){
 const {turn,frame,block,bar}=f
 turn(ash,[[3.93,.516],[4.178,.612],[4.177,.793],[4.011,.926],[3.991,1.171],[3.681,1.392],[3.554,1.39]],68)
 turn(rock,[[3.77,1.421],[3.803,1.477],[3.791,1.589],[3.692,1.676],[3.512,1.658]],68)
 turn(iron,[[3.939,.899],[4.16,.876],[4.161,.941],[3.931,.953]],68)
 // Cut voussoirs over an iron-bound oak door. The transom sits in front
 // of the load-bearing wall but behind the individual stone blocks.
 const [,y,width,h]=openings[0],r=widthAt(y+h*.5),a=width*.5,face=.271
 frame(0,y,r);w.frame(0,y,r)
 for(let side of [-1,1]){
   for(let j=0;j<6;j++){
    const depth=.664+.012*sin(j*1.53+side)
    block(grain(salt,.863+.106*cos(j*2.78+side)),side*(a+.128),h*(j+.5)/6,face-depth*.5,.276,h/6-.009,depth)
   }
   block(ash,side*(a+.007),h*.5,.061,.064,h,.339)
   block(coal,side*(a-.031),h*.5,.024,.056,h+.044,.091)
   block(iron,side*(a+.125),h-.053,.027,.36,.118,.544)
 }
 const origin=[0,h,0]
 for(let j=0;j<13;j++){
   const start=-half+PI*j/13,end=-half+PI*(j+1)/13
   const thick=j===6?.904:.873,d=j===6?face+.043:face
   turn(grain(salt,.865+.13*cos(j*1.88)),[[.588,-.311],[thick,-.311],[thick,d-.024],[thick-.018,d],[a,d],[.588,d-.028],[.588,-.311]],3,start+.006,end-.006,origin,left,Z,Y)
 }
 turn(coal,[[.54,-.148],[.619,-.146],[.62,.042],[.554,.065],[.537,.061],[.537,-.15]],20,-half,half,origin,left,Z,Y)
 const warm=[1.63,.683,.194,1,0]
 w.turn(warm,[[.586,.012],[0,.012]],24,-half,half,origin,left,Z,Y)
 for(let j=-2;j<=2;j++)bar(coal,[0,h,.079],[.566*sin(j*PI/6),h+.566*cos(j*PI/6),.079],.018,5)
 turn(coal,[[.25,.031],[.28,.031],[.28,.103],[.25,.103],[.25,.03]],14,-half,half,origin,left,Z,Y)
 block(coal,0,h-.01,.03,width+.16,.111,.183)
 // A shielded oil light under the fanlight. Its light on the door is
 // evaluated locally, without changing the light list of the entire sea.
 bar(iron,[0,h,.083],[0,h,.437],.035,8)
 turn(bronze,[[.039,h-.081],[.187,h-.068],[.189,h-.031],[.063,h+.032],[.029,h+.017]],18,0,TAU,[0,0,.421])
 w.turn([4.43,1.813,.535,1,0],[[0,h-.212],[.076,h-.156],[.077,h-.061],[.016,h-.051]],16,0,TAU,[0,0,.421])
 for(let x of [-.066,.066])bar(iron,[x,h-.187,.445],[x,h-.049,.459],.009,5)
 block(black,0,h*.5,-.151,width,h,.206)
 for(let j=-4;j<=4;j++)block(grain(green,1.6+.21*cos(j*4.76)),j*.124,1.026,-.028,.119,2.061,.059)
 for(let side of [-1,1]){
   block(green,side*.487,h*.5,.026,.088,2.012,.073)
   for(let h of [.39,1.69]){
    block(iron,side*.32,h,.069,.44,.068,.041)
    bar(iron,[side*.538,h-.073,.092],[side*.538,h+.074,.092],.034,7,true)
    for(let x of [.183,.457])bar(bronze,[side*x,h,.083],[side*x,h,.109],.014,6,true)
   }
 }
 for(let k of [.099,.889,2.003])block(green,0,k,.033,.972,.104,.07)
 block(iron,-.37,1.002,.037,.093,.251,.046)
 bar(bright,[-.371,1.052,.041],[-.371,1.052,.133],.03,9,true)
 bar(bronze,[-.379,1.052,.128],[-.21,1.052,.127],.022,6,true)
 // The number is brass relief, not another flat sprite or a font.
 bar(bronze,[0,1.441,.022],[0,1.441,.061],.201,28,true)
 bar(green,[0,1.441,.061],[0,1.441,.069],.172,28,true)
 for(const [u,v,x,b] of [[-.089,.063,-.05,.095],[-.05,.095,-.05,-.083],[.002,.081,.106,.081],[.106,.081,.025,-.084]])
   bar(bright,[u,1.441+v,.082],[x,1.441+b,.082],.016,5)
 for(let i=0;i<7;i++){
   const d=.378+.237*i,top=.019-i*.1516
   block(grain(rock,.727+.124*cos(i*1.93)),0,(top-1.056)*.5,d,1.84,top+1.056,.27)
   block(grain(salt,.951+.074*sin(i*1.58)),0,top-.012,d+.057,1.873,.063,.291)
 }
 for(let side of [-1,1]){
   const x=.834*side
   for(let i of [0,3,6]){
     const p=.414+.237*i,y=-.1516*i
     bar(iron,[x,y,p],[x,y+.972,p],.034,7)
     bar(coal,[x,y+.011,p],[x,y+.063,p],.079,7,true)
     bar(bronze,[x,y+.878,p],[x,y+.951,p],.051,8,true)
   }
   bar(iron,[x,.985,.179],[x,.956,.414],.042,8)
   bar(pewter,[x,.956,.414],[x,.024,1.87],.043,8,true)
   bar(iron,[x,.516,.414],[x,-.395,1.836],.023,6)
   // Vertical access to the low landing. The external wall hides it on
   // heavy seas but the top two rungs break the edge of the apron.
   bar(iron,[x*.529,-.781,2.011],[x*.529,-.58,2.356],.042,7)
   bar(iron,[x*.529,-.589,2.356],[x*.529,-2.4,2.463],.041,7)
 }
 for(let i=0;i<5;i++)bar(iron,[-.441,-1.028-i*.279,2.393+.017*i],[.441,-1.028-i*.279,2.393+.017*i],.034,6)
 frame();w.frame()
}
function reveals(f,w){
 const {block,frame,bar}=f
 for(let i=1;i<openings.length;i++){
   const [a,y,width,h]=openings[i],r=widthAt(y+.5*h)
   const d=width/2
   frame(a,y,r);w.frame(a,y,r)
   block(ash,0,-.016,-.118,width+.31,.183,.582)
   block(rock,0,h+.068,-.117,width+.263,.185,.556)
   block(salt,0,-.035,.073,width+.443,.114,.471)
   block(salt,0,h+.169,.046,width+.335,.084,.283)
   for(let side of [-1,1]){
    block(rock,side*(d+.033),h*.5,-.145,.162,h,.548)
    block(salt,side*(d+.061),h*.5,.129,.144,h,.096)
    block(green,side*(d-.071),h*.5,-.136,.09,h,.092)
    block(iron,side*(d-.134),h*.5,-.122,.037,h,.064)
    bar(iron,[side*(d+.032),h-.116,.159],[side*(d+.032),h-.047,.159],.024,5)
   }
   for(let u of [.108,h-.07])block(green,0,u,-.138,width-.21,.079,.087)
   block(coal,0,h*.5,-.069,.05,h-.159,.061)
   for(let u of [h*.39,h*.68])block(coal,0,u,-.091,width-.19,.041,.056)
   const intensity=[0,1.492,.053,1.888,.066,.842,1.713,.045][i]
   const light=[intensity,intensity*.529+.067,intensity*.164+.073,1,0]
   // Different floor uses and different heights of inner blackout shades.
   w.panel(light,[-d,.04,-.196],[d,.04,-.196],[d,h,-.196],[-d,h,-.196])
   const curtain=[0,.17,.418,.026,.36,.78,.164,.41][i]
   block(night,0,h*(1-curtain*.5),-.172,width-.167,h*curtain,.017)
   if(i===3||i===6){
     for(const side of [-1,1]){
      frame(a+side*(d+.333)/r,y,r+.155)
      const shutter=-side*(i===3?.045:.139)
      block(green,0,h*.5,0,.378,h*.94,.107,shutter)
      for(let v=0;v<7;v++)block(iron,0,.176+v*.148,.062,.321,.079,.049,shutter)
      for(let v of [.114,h-.114])block(bronze,-side*.145,v,.058,.309,.048,.044,shutter)
     }
   }
 }
 frame();w.frame()
 // An oxidised downpipe, a separate lightning conductor, and socket collars.
 for(let [a,r,b] of [[1.113,.053,oxide],[-1.009,.025,bronze],[2.95,.048,green]]){
   frame(a)
   for(let j=0;j<13;j++){
     const h=.941+j,lo=widthAt(h)+r+.098,hi=widthAt(h+1)+r+.098
     bar(b,[0,h,lo],[0,h+1.001,hi],r,7)
     if(j%2===1)continue
     bar(iron,[0,h-.049,lo],[0,h+.047,lo-.01],r+.019,6,true)
     block(iron,0,h,lo-.106,.179,.058,.168)
   }
   bar(iron,[0,13.94,2.446],[0,14.486,2.717],r+.012,6)
   bar(iron,[0,14.486,2.717],[0,15.345,3.944],r+.012,7)
   if(a>0)bar(b,[0,.942,widthAt(.94)+r+.099],[0,.753,4.22],r,6)
 }
 frame()
}

const deck=15.782,lower=16.872,upper=21.056,cap=21.452
const facets=14,step=TAU/facets,paneR=2.417
function walkway(f){
 const {turn,frame,block,bar}=f
 // Corbelled ring beam below the cast-iron deck.
 turn(ash,[[2.272,13.619],[2.473,13.749],[2.503,13.881],[2.461,13.926],[2.472,14.267],[2.681,14.43],[2.798,14.656],[3.17,14.993],[3.35,15.126],[3.47,15.366],[3.794,15.552]],57)
 turn(salt,[[2.363,13.53],[2.484,13.541],[2.536,13.606],[2.54,13.771],[2.427,13.799]],56)
 turn(iron,[[2.489,13.681],[2.578,13.684],[2.592,13.785],[2.478,13.784]],56)
 turn(rock,[[2.492,14.212],[2.634,14.234],[2.679,14.432],[2.496,14.433]],56)
 turn(coal,[[2.412,15.366],[4.042,15.403],[4.249,15.551],[4.262,15.678],[4.291,deck-.044],[4.263,deck],[.04,deck]],64)
 turn(oxide,[[4.228,15.472],[4.296,15.484],[4.293,15.686],[4.23,15.703]],64)
 turn(bronze,[[4.284,15.576],[4.342,15.587],[4.342,15.653],[4.298,15.67]],64)
 for(let j=0;j<16;j++){
   const a=TAU*(j+.33)/16-PI
   frame(a)
   block(ash,0,14.144,2.456,.394,.538,.362)
   block(iron,0,14.467,2.632,.448,.126,.351)
   block(coal,0,15.371,3.346,.297,.118,1.571)
   bar(iron,[0,14.493,2.613],[0,15.38,3.936],.122,7)
   bar(iron,[0,14.793,3.048],[0,15.384,3.086],.068,6)
   bar(bronze,[0,15.126,3.578],[0,15.195,3.678],.139,7,true)
   if(j%4===0){
     // Scuppers discharge over the face rather than into the window heads.
     bar(oxide,[0,15.552,4.199],[0,15.413,4.66],.093,8)
     bar(iron,[0,15.432,4.604],[0,15.402,4.68],.116,8)
   }
 }
 frame()
 turn(iron,[[4.033,deck],[4.136,deck],[4.136,deck+.082],[4.039,deck+.082],[4.039,deck]],56)
 for(const [h,d,c] of [[.544,.027,iron],[1.127,.041,pewter]]){
   const r=4.086,y=deck+h
   turn(c,[[r-d,y],[r,y-d],[r+d,y],[r+.691*d,y+.757*d],[r-.49*d,y+.851*d],[r-d,y]],54)
 }
 for(let i=0;i<23;i++){
   frame(TAU*(i+.64)/23)
   bar(iron,[0,deck+.072,4.086],[0,deck+1.139,4.086],.039,7)
   bar(coal,[0,deck+.047,4.086],[0,deck+.272,4.086],.077,6,true,.051)
   bar(bronze,[0,deck+1.043,4.086],[0,deck+1.178,4.086],.058,7,true)
   if(i%2===0)bar(iron,[0,deck+.07,3.82],[0,deck+.702,4.086],.024,5)
 }
 frame()
}
function lantern(f){
 const {turn,frame,block,bar}=f
 const edge=paneR*Math.cos(step/2)
 const y=(upper+lower)/2
 turn(iron,[[2.514,deck],[2.612,deck+.023],[2.657,deck+.135],[2.596,deck+.213],[2.419,deck+.237],[2.418,lower],[2.31,lower]],facets,-step*.5,TAU-step*.5)
 turn(green,[[2.39,deck+.166],[2.448,deck+.198],[2.448,lower-.095],[2.369,lower-.069]],facets,-step*.5,TAU-step*.5)
 turn(oxide,[[2.299,lower-.163],[2.549,lower-.124],[2.566,lower-.04],[2.38,lower+.023],[.02,lower-.004]],facets,-step*.5,TAU-step*.5)
 turn(bronze,[[2.392,lower+.009],[2.457,lower+.008],[2.457,lower+.064],[2.356,lower+.049]],facets,-step*.5,TAU-step*.5)
 const ox=color(0x913d28,.621,.342)
 for(let i=0;i<facets;i++){
   const a=step*i,start=a-step*.5
   frame(start)
   block(coal,0,y,paneR,.103,upper-lower+.024,.193)
   block(iron,0,y,paneR+.102,.064,upper-lower-.168,.041)
   block(oxide,0,deck+.513,paneR+.025,.089,.974,.092)
   for(let h of [lower+.119,upper-.101]){
     block(coal,0,h,paneR,.175,.177,.268)
     bar(bronze,[0,h,paneR+.121],[0,h,paneR+.168],.033,6,true)
   }
   frame(a)
   // A narrow hot-weather vent and hinges stand proud of each lower panel.
   if(i%2===0){
    block(coal,0,deck+.563,edge+.037,.61,.479,.073)
    for(let j=0;j<5;j++)block(iron,0,deck+.414+.075*j,edge+.102,.495,.048,.104)
    block(oxide,0,deck+.802,edge+.088,.653,.074,.161)
   }else{
    block(iron,0,deck+.544,edge+.046,.818,.548,.027)
    block(ox,0,deck+.536,edge+.067,.729,.464,.024)
   }
   // Cross-braces alternate on the weather side. The main sight line is open.
   const off=paneR*sin(step/2)
   if(i%2){
    const sign=i%4===1?-1:1
    bar(iron,[sign*off,lower+.028,edge+.024],[-sign*off,upper-.048,edge+.024],.023,5)
   }
   bar(iron,[-off,upper-.564,edge+.033],[off,upper-.564,edge+.033],.022,6)
 }
 frame()
 // A service landing on the protected side of the gallery.
 frame(-1.677,deck,3.17)
 for(let s of [-1,1])bar(iron,[s*.368,.037,-.081],[s*.368,5.942,-.393],.046,7,true)
 for(let j=0;j<16;j++){
   const y=.336+.343*j,d=-.081-.052*y
   bar(pewter,[-.363,y,d],[.364,y,d],.028,6)
 }
 for(let y of [1.36,3.47,5.256])for(let s of [-1,1])bar(iron,[s*.368,y,-.081-y*.052],[s*.368,y,-.827],.037,6)
 frame()
}
function dome(f,vane){
 const {turn,frame,block,bar}=f
 turn(iron,[[.021,upper-.017],[2.517,upper-.012],[2.536,upper+.119],[2.526,upper+.283],[2.99,upper+.341],[3.001,cap]],56)
 turn(bronze,[[2.511,upper+.017],[2.597,upper+.043],[2.607,upper+.101],[2.519,upper+.124]],56)
 const plates=[[3.008,cap-.023],[3.009,cap+.091],[2.863,cap+.166],[2.707,cap+.286],[2.584,cap+.543],[2.314,cap+.945],[1.943,cap+1.286],[1.464,cap+1.559],[.818,cap+1.763],[.393,cap+1.874]]
 // Sheet copper with standing seams. At high incidence the edge catches
 // the sky in a continuous line, regardless of the azimuth of the sun.
 const copper=color(0x3d6c69,.541,.741)
 for(let j=0;j<18;j++){
   const a=TAU*j/18
   const material=grain(copper,1.126+.18*sin(j*.93)+.28*cos(j*3.37))
   turn(material,plates,4,a,a+TAU/18)
   frame(a)
   for(let i=2;i<plates.length;i++){
     const [r,y]=plates[i-1],[s,t]=plates[i]
     bar(oxide,[0,y+.024,r+.014],[0,t+.024,s+.014],.032,5)
   }
   frame()
 }
 turn(oxide,[[2.863,cap-.092],[3.09,cap+.019],[3.114,cap+.147],[3.059,cap+.151],[3.031,cap+.038],[2.981,cap+.023]],60)
 turn(bronze,[[3.042,cap+.076],[3.121,cap+.092],[3.123,cap+.137],[3.054,cap+.147]],60)
 turn(iron,[[.489,23.164],[.673,23.244],[.675,23.371],[.593,23.404],[.526,23.796],[.473,23.856],[.014,23.863]],32)
 for(let h of [23.473,23.582,23.692])turn(oxide,[[.516,h],[.642,h-.029],[.641,h+.023],[.508,h+.059]],30)
 turn(oxide,[[.037,23.739],[.712,23.794],[.731,23.838],[.628,23.929],[.557,24.097],[.263,24.233],[.093,24.266]],34)
 turn(bronze,[[.16,24.186],[.161,24.439],[.102,24.516],[.067,24.597],[.035,25.702],[.005,25.953]],16)
 // An iron weather vane aligns with the same gusts as the flag on the ferry.
 const {panel}=vane
 vane.bar(bronze,[-1.006,0,0],[1.186,0,0],.038,6,true)
 vane.bar(bronze,[0,-.159,0],[0,.172,0],.093,8,true)
 for(let s of [-1,1]){
   const z=s*.008
   const points=[[-.923,-.292,z],[-.41,-.106,z],[-.41,.124,z],[-.923,.314,z]]
   if(s<0)points.reverse()
   panel(oxide,...points)
 }
 vane.bar(oxide,[-.934,-.307,0],[-.934,.336,0],.041,5)
 vane.bar(pewter,[.844,-.124,0],[1.162,0,0],.036,5)
 vane.bar(pewter,[.844,.124,0],[1.162,0,0],.036,5)
}

// Reduced model of a four-panel optic. The dioptric middle is ground in
// concentric rings, the two crowns are turned glass with annular prisms.
// A refracting panel at the centre of the spotlight follows its trunnions.
function fresnel(parent,source,panorama){
 const glass=new T.ShaderMaterial({
   name:'Crown glass',
   uniforms:{power:source,panorama:{value:panorama}},
   vertexShader:`
   varying vec3 p,eye,n;
   void main(){
     eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
     p=position;n=normal;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
   fragmentShader:`
   varying vec3 p,eye,n;
   uniform float power;
   uniform samplerCube panorama;
   uniform mat4 modelMatrix;
   // Only light that passes between the lantern posts sees the actual
   // marine radiance probe. The rest sees rain, black iron or copper.
   vec3 room(vec3 localRay,float softness){
     vec3 ray=normalize(mat3(modelMatrix)*localRay);
     vec3 q=mat3(modelMatrix)*p;
     float b=dot(ray.xz,q.xz),c=max(.0001,dot(ray.xz,ray.xz));
     float t=(sqrt(b*b+c*(5.8419-dot(q.xz,q.xz)))-b)/c;
     vec3 h=q+ray*min(t,12.);
     float frame=abs(fract(2.22817*atan(h.x,h.z+.000001))-.5);
     float sky=smoothstep(.039,.068+.139*softness,frame)*(1.-smoothstep(1.914,2.123,abs(h.y)));
     vec3 sea=textureLod(panorama,ray,.66+softness*2.761).rgb;
     vec3 edge=vec3(.021,.027,.029)+vec3(.094,.043,.011)*power*(.31+.69*smoothstep(1.68,2.139,h.y));
     return mix(edge,sea,sky);
   }
   void main(){
     vec3 I=normalize(p),V=normalize(eye-p);
     float face=floor(atan(p.x,p.z)*.63661977+.5)*1.57079633;
     vec3 Z=vec3(sin(face),0.,cos(face));
     vec3 X=vec3(Z.z,0.,-Z.x);
     float top=smoothstep(.75,.805,abs(p.y));
     float rho=length(vec2(dot(p,X),p.y));
     float d=(rho-.118)*10.43;
     float v=mix(d,9.56*(abs(p.y)-.782),top);
     float blur=max(.0001,mix(fwidth(d),fwidth(p.y)*9.56,top));
     float edge=abs(fract(v+.5)-.5);
     float detail=1.-smoothstep(.248,.909,blur);
     float split=detail*smoothstep(-.06,.083,v);
     float phase=fract(v);
     float rim=1.-smoothstep(.016,.071+.436*blur,edge);
     float facet=split*(1.-smoothstep(.11,.397,phase));
     float bevel=split*smoothstep(.793,.94,phase);
     float mag=dot(p,X);
     float aperture=1.-smoothstep(.75,.835,abs(mag));
     float selected=.06+.94*smoothstep(.724,.974,-Z.z);
     // A polished cut redirects the ray from the origin along its panel
     // axis by Snell's law. The reset face and rounded arrises do not.
     vec3 outside=normalize(n);
     vec3 slope=normalize(I*1.522-Z);
     vec3 polished=normalize(mix(slope,I,.201+.263*(phase-.5)*split));
     vec3 crown=normalize(mix(outside,slope,.29+.237*facet));
     vec3 N=normalize(mix(polished,crown,top));
     vec3 bevelNormal=normalize(mix(N,I,bevel));
     vec3 reflected=reflect(-V,bevelNormal);
     float ci=clamp(dot(V,bevelNormal),0.,1.);
     float F=.0432+.9568*pow(1.-ci,5.);
     vec3 inner=refract(-V,bevelNormal,.65703);
     float shell=.047+.058*facet+.012*split*cos(phase*6.2832);
     vec3 B=p+inner*shell;
     vec3 transmitted=refract(inner,normalize(B),1.522);
     float valid=smoothstep(.16,.92,length(transmitted));
     vec3 ray=mix(-V,transmitted,valid);
     vec3 offset=B-dot(B,ray)*ray;
     float through=dot(offset*vec3(1.,.617,1.),offset*vec3(1.,.617,1.));
     float focus=exp(-through*38.)*valid;
     float rayWidth=exp(-through*5.67)*valid;
     float caustic=pow(max(0.,dot(V,I)),18.);
     vec3 reflection=room(reflected,1.-detail);
     vec3 beyond=room(ray,.361+.181*facet);
     vec3 glass=mix(vec3(.752,.926,.956)*beyond,reflection,F);
     float onion=.49+.259*cos(phase*6.2832)+.11*cos(phase*12.5664);
     float rayTint=.037+.121*max(0.,dot(V,I))+.061*selected;
     float lead=.98*split*rim;
     float falloff=.527+.472*aperture;
     float oil=falloff*(.171+.829*selected)*(.311*rayWidth+focus*2.671);
     float pulse=(phase-.136)*15.;
     float spark=exp(-pulse*pulse)*split;
     float glow=rayTint+oil+.43*caustic+.23*bevel+.49*spark*rayWidth;
     float crownTint=mix(1.,.686,top);
     float lensGray=mix(.378,1.,aperture);
     vec3 flame=mix(vec3(1.,.378,.063),vec3(1.,.827,.547),min(1.,.84*focus+.33*caustic+.14*selected));
     vec3 lamp=flame*(.738+.84*onion*split)*glow*crownTint*lensGray;
     float farView=1.-exp(-.000112*dot(eye-p,eye-p));
     lamp+=vec3(1.,.561,.166)*.781*farView;
     lamp+=vec3(.036,.021,.003)*(1.-detail)*rayWidth;
     vec3 color=mix(glass*.857+lamp*power,vec3(.013,.016,.022)+reflection*.184,lead);
     float mist=1.-exp(-.0000177*dot(eye-p,eye-p));
     gl_FragColor=vec4(mix(color,vec3(.035,.071,.134),mist),1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`
 })
 const profile=[[.731,-1.512]]
 for(let i=7;i>0;i--){
   const h=.78+(i-1)*.1045,r=1.133-.0067*i*i
   profile.push([r+.034,-h-.013],[r-.048,-h])
 }
 profile.push([1.168,-.78],[1.19,-.343],[1.199,0],[1.19,.343],[1.168,.78])
 for(let i=1;i<=7;i++){
   const h=.78+(i-1)*.1045,r=1.133-.0067*i*i
   profile.push([r-.048,h],[r+.034,h+.013],[r-.081,h+.102])
 }
 const g=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),compactMap()?24:40)
 const optic=dynamic(mesh(parent,g,glass));optic.name='Four bulls-eyes and stepped crowns'
 optic.castShadow=false;optic.receiveShadow=false
}
const gearSpan=.695
function sector(f,pinion=false){
 // The sector and pinion have a 40 : 10 pitch ratio. Only the arc in
 // use carries teeth on the heavy tilting cradle.
 const a=pinion?.107:.524,b=pinion?.165:.58,hub=pinion?.047:.424
 const k=pinion?10:40,n=pinion?10:25,w=TAU/k
 const x=1.359,z=1.291,minusY=[0,-1,0],minusZ=[0,0,-1]
 const color=pinion?bright:bronze
 f.turn(color,[[hub,z],[a,z],[a,x],[hub,x],[hub,z]],n,pinion?0:-w*n*.5,pinion?TAU:w*n*.5,O,minusZ,X,minusY)
 const at=(x,r,t)=>[x,-r*cos(t),-r*sin(t)]
 for(let j=0;j<n;j++){
   const t=(pinion?j:j-12)*w
   const face=u=>[at(u,a-.002,t-w*.242),at(u,b,t-w*.14),at(u,b,t+w*.14),at(u,a-.002,t+w*.242)]
   const p=face(x),q=face(z)
   f.panel(color,...p)
   for(let h=0;h<3;h++)f.panel(h===1?bright:color,p[h],q[h],q[h+1],p[h+1])
 }
 if(!pinion)for(let a of [-1.81,-1.17,-.579,0,.579,1.17,1.81]){
   f.bar(bronze,at(1.325,.116,a),at(1.325,.463,a),.029,5)
   f.bar(bright,at(1.355,.467,a),at(1.37,.467,a),.018,6,true)
 }
}
function optics(stand,rotor,pinion,cage){
 const drive=forge(stand,cage,'Roller carriage and azimuth ring')
 const {turn,bar,block,frame}=drive
 // The largest rolling circle of the drum is 1.815 m. A 1.922 m
 // trunnion centre height leaves clearance throughout its full travel.
 turn(iron,[[.782,-2.136],[.751,-2.074],[.798,-1.989],[1.398,-1.979],[1.424,-1.954],[1.423,-1.922],[.01,-1.922]],42)
 turn(bronze,[[1.292,-2.031],[1.426,-2.046],[1.467,-2.021],[1.467,-1.954],[1.292,-1.979]],42)
 const rollers=compactMap()?16:24
 for(let j=0;j<rollers;j++){
  const a=j*TAU/rollers
  frame(a)
  bar(iron,[0,-2.041,.856],[0,-2.041,1.217],.064,6,true)
  block(bright,0,-1.992,1.462,.118,.087,.068)
 }
 frame()
 for(let s of [-1,1]){
   bar(iron,[s*1.34,-1.937,0],[s*1.546,-.063,0],.094,8)
   bar(bronze,[s*1.152,0,0],[s*1.621,0,0],.181,18,true)
   bar(iron,[s*1.621,0,0],[s*1.702,0,0],.22,18,true)
   bar(bright,[s*1.689,0,0],[s*1.731,0,0],.103,16,true)
   bar(bronze,[s*1.73,0,0],[s*1.772,0,0],.072,6,true)
   const bolts=compactMap()?4:8
   for(let j=0;j<bolts;j++){
     const a=j*TAU/bolts,y=.162*sin(a),z=.162*cos(a)
     bar(pewter,[s*1.698,y,z],[s*1.726,y,z],.022,6,true)
   }
   for(let side of [-1,1]){
    bar(coal,[s*1.317,-1.936,side*.464],[s*1.551,-.131,side*.063],.061,6)
   }
 }
 bar(iron,[1.264,-gearSpan,0],[1.601,-gearSpan,0],.067,8,true)
 bar(bronze,[1.5,-gearSpan,0],[1.568,-gearSpan,0],.126,12,true)
 bar(bright,[1.578,-gearSpan,0],[1.609,-gearSpan,0],.073,6,true)
 const jack=forge(pinion,cage,'Elevation gear')
 sector(jack,true)
 jack.build()
 drive.build()
 const drum=forge(rotor,cage,'Rotating trunnion cage')
 for(let s of [-1,1]){
   const h=1.518*s,k=.764*s
   drum.turn(bronze,[[.021,h-.052],[.86,h-.052],[.914,h-.019],[.914,h+.044],[.089,h+.051],[.021,h+.026]],32)
   drum.turn(bright,[[1.133,k-.041],[1.213,k-.043],[1.221,k+.014],[1.18,k+.047],[1.121,k+.048]],42)
   drum.turn(iron,[[.043,h+.091*s],[.11,h+.091*s],[.126,h+.017*s]],18)
 }
 for(let j=0;j<4;j++){
  drum.frame((j+.5)*TAU/4)
  drum.block(bronze,0,0,1.182,.118,1.579,.127)
  for(let s of [-1,1]){
    drum.bar(bronze,[0,s*.751,1.187],[0,s*1.524,.852],.046,6)
    drum.block(bright,0,s*.749,1.236,.174,.153,.079)
  }
  drum.block(coal,0,0,1.255,.064,.92,.062)
 }
 drum.frame()
 sector(drum)
 drum.build()
}
function panes(parent,clock){
 const material=new T.MeshStandardMaterial({color:0xbcd5db,roughness:.149,metalness:.18,transparent:true,depthWrite:false,opacity:.124})
 material.name='Rain on storm panes'
 material.onBeforeCompile=shader=>{
   shader.uniforms.seconds=clock
   shader.vertexShader='varying vec2 panel;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npanel=uv*vec2(14.81,4.18);')
   shader.fragmentShader='uniform float seconds;varying vec2 panel;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     float nn=clamp(dot(normalize(vViewPosition),normal),.0,1.);
     float wet=1.-smoothstep(.011,.075,length(fwidth(panel)));
     float id=floor(panel.x*6.37);
     float randomLine=fract(sin(id*7.34)*4868.);
     float h=panel.y+.34*seconds*(1.+.519*randomLine)+8.*randomLine;
     vec2 q=fract(vec2(panel.x*6.37,h*.807))-.5;
     q.x+=.487*(randomLine-.51)+.026*cos(13.*panel.y+.78*id)+.037*sin(20.*panel.y+12.*randomLine);
     float bead=1.-smoothstep(.024,.084,length(q*vec2(1.,5.)));
     float stream=(1.-smoothstep(.007,.03,abs(q.x)))*smoothstep(-.003,.11,q.y)*(1.-smoothstep(.103,.441,q.y));
     float film=wet*(bead+.278*stream);
     outgoingLight+=film*mix(vec3(.071,.237,.296),vec3(.771,.836,.891),smoothstep(-.033,.014,q.x));
     diffuseColor.a=.063+.437*pow(1.-nn,4.)+.46*film;
     #include <opaque_fragment>`)
 }
 const g=new T.CylinderGeometry(paneR,paneR,upper-lower,facets,1,true,-step*.5).toNonIndexed()
 g.computeVertexNormals()
 const pane=dynamic(mesh(parent,g,material,0,(upper+lower)/2,0));pane.renderOrder=1
}
export function tower(g,M){
 const q=group(g),site=group(q),beam=group(q,0,1.445,0)
 site.scale.setScalar(1/scale)
 const metal=fittingsMaterial(M)
 const lit=new T.MeshBasicMaterial({map:M.brass.map,vertexColors:true})
 const parts=fixedParts(),compass=group(site,0,25.013,0)
 const rotor=group(beam),lens=group(rotor),pinion=group(rotor,0,-gearSpan,0)
 rotor.scale.setScalar(1/scale)
 const clock={value:0},source={value:1}
 masonry(site,parts.wall)
 mount(site,parts.main,metal,'Foundation, gallery and lantern')
 mount(compass,parts.vane,metal,'Wind vane')
 const windows=mount(site,parts.windows,lit,'Light behind the reveals')
 windows.castShadow=windows.receiveShadow=false
 optics(rotor,lens,pinion,metal);fresnel(lens,source,g.environment);panes(site,clock)
 const bulb=dynamic(mesh(lens,new T.SphereGeometry(.146,12,9),M.light))
 bulb.castShadow=false;bulb.scale.y=1.58
 const light=new T.PointLight(0xffb95e,47,27,2)
 beam.add(light)
 const collar=group(beam);collar.scale.setScalar(.343)
 const haze=glow(collar,0,0,0,.82,0xffb44d,.674)
 const cone=shaft(beam,M.spectrum)
 const spot=new T.SpotLight(0xffd083,24138,148,.102,.76,2)
 beam.add(spot,spot.target)
 spot.position.set(0,0,-.217)
 spot.target.position.set(0,-.296,-.954)
 const center=v()
 function tick(t,dt,aim){
   clock.value=t
   source.value=clamp(light.intensity/34,0,1.57)
   // The lamp is a near-water pilot light. Its lens tilts toward buoys
   // while the whole carriage turns in azimuth around the lamp filament.
   if(aim){
     q.updateWorldMatrix(true,false)
     center.set(0,1.445,0).applyMatrix4(q.matrixWorld)
     const elevation=atan2(aim.y-center.y,hypot(aim.x-center.x,aim.z-center.z))
     lens.rotation.x=elevation
     pinion.rotation.x=PI/10-4*elevation
     spot.position.set(0,.217*sin(elevation),-.217*cos(elevation))
   }
   const wind=t-.346
   const gust=1+.193*sin(wind*.501)+.061*cos(wind*.741)
   compass.rotation.y=-atan2(-1.742-.764*sin(.43*wind),-4.5*gust)+.009*sin(3.62*t)
 }
 return {q,beam,bulb,light,haze,cone,spot,tick,lens}
}
